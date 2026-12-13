// Nối mô phỏng trận với màn hình: vòng lặp khung hình, Canvas, giọng đọc, tiếng động và số liệu HUD.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import useGameLoop from "../useGameLoop";
import { createRenderer } from "./renderer";
import { playWindSound } from "./sounds";
import { BOSS_NAMES } from "./labels";
import { SKILL_IDS } from "../../../domain/windBlade/config";
import { createBattle } from "../../../domain/windBlade/engine";
import { skillReady } from "../../../domain/windBlade/skills";
import { speakText, stopSpeaking } from "../../../utils/speech";
import { t } from "../../../i18n";

const BANNER_SECONDS = 1.7;
// Đủ lâu để xem đòn cuối trước khi hiện bảng tổng kết
const RESULT_DELAY = 1.4;
const BOSS_CASTS = ["burst", "waves", "cross", "sweep", "line", "slam"];
/** Sự kiện chỉ cần phát đúng một tiếng. */
const SIMPLE_SOUNDS = {
  strike: "strike",
  tornado: "tornado",
  impact: "impact",
  slash: "slash",
  blocked: "blocked",
  hurt: "hurt",
  buy: "buy",
  hint: "hint",
  mistake: "wrong",
};

/** Mặt chữ của một địch: đang khóa thì theo chữ đang gõ. */
const infoOf = (battle, judge, typed, enemy) => {
  const match = enemy.id === battle.state.lockId && typed ? judge(typed, enemy.word) : null;
  return match ? { form: match.form, done: match.done } : { form: enemy.word.forms[0].show, done: 0 };
};

function snapshot(battle, judge, typed) {
  const { state } = battle;
  const locked = state.enemies.find((enemy) => enemy.id === state.lockId);
  return {
    phase: state.phase,
    hp: Math.ceil(state.hero.hp),
    maxHp: state.hero.maxHp,
    rage: state.rage,
    gold: state.gold,
    wave: state.wave,
    solved: state.stats.solved,
    score: state.score,
    combo: state.combo,
    stacks: state.stacks,
    items: Object.keys(state.items),
    skills: Object.fromEntries(
      SKILL_IDS.map((id) => [id, { ready: skillReady(state, id), cooldown: Math.ceil(state.cooldowns[id]) }])
    ),
    enemies: state.enemies.length,
    target: locked
      ? { prompt: locked.word.prompt.text, lang: locked.word.answers[0].lang, hints: locked.hints, ...infoOf(battle, judge, typed, locked) }
      : null,
  };
}

/**
 * `frozen`: mô phỏng đứng lại (cửa hàng, tạm dừng). `halted`: dừng cả vòng vẽ.
 * `typedRef`: chữ đang gõ, `headingRef`: phím mũi tên đang giữ.
 */
export default function useBattle({ config, speak, showWord, sprites, canvasRef, typedRef, headingRef, frozen, halted, onFinish }) {
  const [battle] = useState(() => createBattle(config));
  const [hud, setHud] = useState(() => snapshot(battle, config.judge, ""));
  const [banner, setBanner] = useState(null);
  const hudKey = useRef("");
  const rendererRef = useRef(null);
  const wrongRef = useRef(false);
  const serial = useRef(0);
  const finishRef = useRef(onFinish);

  useLayoutEffect(() => {
    finishRef.current = onFinish;
  });

  const publish = useCallback(() => {
    const next = snapshot(battle, config.judge, typedRef.current);
    const key = JSON.stringify(next);
    if (key === hudKey.current) return;
    hudKey.current = key;
    setHud(next);
  }, [battle, config.judge, typedRef]);

  const draw = useCallback(
    (delta) => {
      rendererRef.current?.draw(
        battle.state,
        { infoOf: (enemy) => infoOf(battle, config.judge, typedRef.current, enemy), wrong: wrongRef.current, showWord },
        delta
      );
    },
    [battle, config.judge, typedRef, showWord]
  );
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = createRenderer(canvas, sprites);
    rendererRef.current = renderer;
    const fit = () => {
      const { width, height } = canvas.parentElement.getBoundingClientRect();
      if (!width || !height) return;
      battle.resize(renderer.resize(width, height));
      drawRef.current(0);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas.parentElement);
    return () => {
      observer.disconnect();
      renderer.destroy();
      rendererRef.current = null;
      stopSpeaking();
    };
  }, [battle, sprites, canvasRef]);

  function handle(event, after) {
    const flash = (text, tone) => {
      serial.current += 1;
      const key = serial.current;
      setBanner({ key, text, tone });
      after(BANNER_SECONDS, () => setBanner((current) => (current?.key === key ? null : current)));
    };

    rendererRef.current?.event(event, battle.state);
    if (SIMPLE_SOUNDS[event.type]) playWindSound(SIMPLE_SOUNDS[event.type]);
    switch (event.type) {
      case "wave":
        playWindSound(event.bosses.length ? "boss" : "wave");
        flash(
          event.bosses.length
            ? t("{name} xuất hiện!", { name: event.bosses.map((kind) => BOSS_NAMES[kind]).join(" & ") })
            : t("Đợt {wave}", { wave: event.wave }),
          event.bosses.length ? "danger" : "info"
        );
        return;
      case "skill":
        playWindSound(event.id);
        return;
      case "cast":
        if (BOSS_CASTS.includes(event.skill)) playWindSound("cast");
        return;
      case "kill":
        playWindSound(event.boss ? "bossdown" : "coin");
        if (event.boss) flash(t("ĐÃ HẠ GỤC!"), "gold");
        return;
      case "wave-clear":
        playWindSound("wave");
        flash(t("QUÉT SẠCH!"), "gold");
        return;
      case "lock":
        if (speak) speakText(event.word.term.text, { lang: event.word.term.lang || "auto" }).catch(() => {});
        return;
      case "win":
      case "lose":
        playWindSound(event.type);
        flash(event.type === "win" ? t("Chiến thắng!") : t("Bạn đã gục ngã"), event.type === "win" ? "gold" : "danger");
        after(RESULT_DELAY, () => finishRef.current(battle.result()));
        return;
      default:
    }
  }

  // Đồng hồ hẹn của vòng lặp đứng lại cùng trận khi tạm dừng
  const afterRef = useRef(null);
  const after = useGameLoop((delta) => {
    if (!frozen) battle.update(delta, headingRef.current);
    for (const event of battle.drainEvents()) handle(event, afterRef.current);
    draw(frozen ? 0 : delta);
    publish();
  }, !halted);
  useLayoutEffect(() => {
    afterRef.current = after;
  });

  return {
    battle,
    hud,
    banner,
    publish,
    setWrong(value) {
      wrongRef.current = value;
    },
    toWorld: (x, y) => rendererRef.current?.toWorld(x, y) ?? null,
    marker: (point) => rendererRef.current?.marker(point),
  };
}
