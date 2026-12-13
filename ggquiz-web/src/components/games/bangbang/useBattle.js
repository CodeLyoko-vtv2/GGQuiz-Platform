// Nối mô phỏng với màn hình: vòng lặp khung hình, Canvas, âm thanh và số liệu cho thanh trạng thái.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import useGameLoop from "../useGameLoop";
import { playBattleSound } from "./battleSound";
import { createRenderer } from "./renderer";
import { createBattle } from "../../../domain/bangbang/engine";

const MAX_STEP = 0.05;
// Đủ lâu để xem vụ nổ cuối trước khi hiện bảng tổng kết
const RESULT_DELAY = 1.6;

function snapshot({ state }) {
  const focus = state.enemies.find((enemy) => enemy.id === state.focusId);
  return {
    wave: state.wave,
    waves: state.waves,
    wallHp: Math.ceil(state.wallHp),
    score: state.score,
    combo: state.combo,
    shield: Math.ceil(state.shield),
    freeze: Math.ceil(state.freeze),
    boost: Math.ceil(state.boost),
    over: state.phase === "won" || state.phase === "lost",
    items: { ...state.items },
    tanks: state.tanks.map((tank) => ({ rage: Math.floor(tank.rage), busy: state.actions.some((action) => action.tank === tank) })),
    hasEnemies: state.enemies.length > 0,
    focus: focus ? { id: focus.id, wordIndex: focus.wordIndex, stage: focus.stage } : null,
  };
}

/**
 * `runningRef`: mô phỏng có tiến không (vẫn vẽ khi đang chờ micro); `paused`: dừng hẳn vòng vẽ.
 * `view`: { badgeOf, promptOf } cho khung đề trên đầu quái.
 */
export default function useBattle({ config, sprites, canvasRef, runningRef, paused, view, onFinish }) {
  const [battle] = useState(() => createBattle(config));
  const [hud, setHud] = useState(() => snapshot(battle));
  const hudKey = useRef("");
  const resultIn = useRef(null);
  const rendererRef = useRef(null);
  const viewRef = useRef(view);
  const finishRef = useRef(onFinish);

  useLayoutEffect(() => {
    viewRef.current = view;
    finishRef.current = onFinish;
  });

  const publish = useCallback(() => {
    const next = snapshot(battle);
    const key = JSON.stringify(next);
    if (key === hudKey.current) return;
    hudKey.current = key;
    setHud(next);
  }, [battle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = createRenderer(canvas, sprites);
    rendererRef.current = renderer;
    const fit = () => {
      const { width, height } = canvas.parentElement.getBoundingClientRect();
      if (!width || !height) return;
      battle.resize(renderer.resize(width, height));
      renderer.draw(battle, viewRef.current, performance.now());
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas.parentElement);
    return () => {
      observer.disconnect();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [battle, sprites, canvasRef]);

  useGameLoop((delta) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    if (runningRef.current) battle.update(Math.min(MAX_STEP, delta));
    for (const event of battle.drainEvents()) {
      if (event.type === "sound") playBattleSound(event.name);
      else if (event.type === "shake") renderer.shake();
      else if (event.type === "finish") resultIn.current = RESULT_DELAY;
    }
    if (resultIn.current !== null) {
      resultIn.current -= delta;
      if (resultIn.current <= 0) {
        resultIn.current = null;
        finishRef.current(battle.result());
        return;
      }
    }
    renderer.draw(battle, viewRef.current, performance.now());
    publish();
  }, !paused);

  const hitTest = useCallback((x, y) => rendererRef.current?.hitTest(x, y, battle.state) ?? null, [battle]);

  return { battle, hud, hitTest, publish };
}
