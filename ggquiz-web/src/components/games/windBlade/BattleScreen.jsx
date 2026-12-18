// Một trận đấu: sân Canvas, ô gõ từ, điều khiển né chiêu, phím tắt, cửa hàng và tạm dừng.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import BattleHud from "./BattleHud";
import ShopDialog from "./ShopDialog";
import useBattle from "./useBattle";
import { playWindSound } from "./sounds";
import { maskOf } from "./paintLabels";
import { GAME_TITLE } from "./labels";
import GameHeader from "../bangbang/GameHeader";
import { keepFocus } from "../bangbang/controls";
import { ITEM_IDS } from "../../../domain/windBlade/config";
import { formatScore } from "../../../utils/gameRecords";
import { t } from "../../../i18n";

const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const SKILL_FN = { F1: "wall", F2: "dash", F3: "ult" };
const SHOP_KEYS = ["Digit1", "Digit2", "Digit3"];
const DOUBLE_CLICK_MS = 320;

function HudItem({ label, children }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold tracking-widest text-gg-muted uppercase">{label}</p>
      <p className="font-display text-lg leading-6 font-bold tabular-nums">{children}</p>
    </div>
  );
}

/** Đề và mặt chữ của mục tiêu đang khóa, ngay trên ô gõ. */
function TargetLine({ target, showWord }) {
  if (!target) return <p className="gg-wind-target text-gg-muted">{t("Gõ chữ đầu tiên của một từ để khóa mục tiêu")}</p>;
  return (
    <p className="gg-wind-target">
      <span className="truncate text-gg-muted">{target.prompt}</span>
      <span className="gg-wind-mask">
        {maskOf(target, showWord).map((item, index) => (
          <span key={index} data-typed={item.typed}>
            {item.char}
          </span>
        ))}
      </span>
    </p>
  );
}

export default function BattleScreen({ config, speak, showWord, sprites, onFinish, onRestart, onExit }) {
  const [paused, setPaused] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(0);
  const [inputKey, setInputKey] = useState(0);
  const composing = useRef(false);
  const typedRef = useRef("");
  const headingRef = useRef({ dx: 0, dy: 0 });
  const held = useRef(new Set());
  const aim = useRef(null);
  const lastRight = useRef(-Infinity);
  const canvasRef = useRef(null);
  const inputRef = useRef(null);

  const view = useBattle({
    config,
    speak,
    showWord,
    sprites,
    canvasRef,
    typedRef,
    headingRef,
    frozen: paused || shopOpen,
    halted: paused,
    onFinish,
  });
  const { battle, hud, banner, publish } = view;
  const intermission = hud.phase === "intermission";
  const shopping = shopOpen || intermission;
  const playing = !paused && !shopping && hud.phase === "playing";

  useEffect(() => {
    if (playing) inputRef.current?.focus({ preventScroll: true });
  }, [playing, inputKey]);

  function syncHeading() {
    let dx = 0;
    let dy = 0;
    for (const code of held.current) {
      dx += ARROWS[code][0];
      dy += ARROWS[code][1];
    }
    headingRef.current = { dx, dy };
  }

  function releaseKeys() {
    held.current.clear();
    syncHeading();
  }

  function clearInput() {
    typedRef.current = "";
    setText("");
    // Đang ghép chữ (Hangul, Kana, Pinyin) thì thay ô nhập để bộ gõ không chèn nốt chữ cũ
    if (composing.current) {
      composing.current = false;
      setInputKey((key) => key + 1);
    }
  }

  function markWrong(isWrong) {
    view.setWrong(isWrong);
    setWrong((count) => (isWrong ? count + 1 : 0));
  }

  function submit(value, run) {
    if (!playing) return;
    typedRef.current = value;
    const outcome = run();
    if (outcome === "fired") clearInput();
    markWrong(outcome === "wrong");
    publish();
  }

  function onType(value) {
    if (value.length > text.length) playWindSound("key");
    setText(value);
    submit(value, () => battle.type(value, { composing: composing.current }));
  }

  const act = (run) => {
    if (!playing) return;
    run();
    publish();
  };
  const castSkill = (id) => act(() => battle.cast(id, aim.current, headingRef.current));
  const hint = () => act(() => battle.hint());

  function openShop() {
    if (!playing) return;
    releaseKeys();
    setShopOpen(true);
  }

  function closeShop() {
    if (intermission) {
      battle.nextWave();
      clearInput();
      markWrong(false);
    }
    setShopOpen(false);
    publish();
  }

  function buy(id) {
    battle.buy(id);
    publish();
  }

  function togglePause() {
    if (hud.phase !== "playing" || shopOpen) return;
    releaseKeys();
    setPaused(!paused);
  }

  function onKeyDown(event) {
    const { code } = event;
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (code === "Escape") {
      handled();
      if (shopOpen && !intermission) closeShop();
      else togglePause();
    } else if (shopping) {
      const item = ITEM_IDS[SHOP_KEYS.indexOf(code)];
      if (item) {
        handled();
        buy(item);
      }
    } else if (!playing) {
      return;
    } else if (ARROWS[code]) {
      handled();
      held.current.add(code);
      syncHeading();
    } else if (SKILL_FN[code]) {
      handled();
      if (!event.repeat) castSkill(SKILL_FN[code]);
    } else if (code === "F4") {
      handled();
      openShop();
    } else if (code === "Tab" && !event.shiftKey) {
      handled();
      if (!event.repeat) hint();
    }
  }

  const keyRef = useRef(onKeyDown);
  const hiddenRef = useRef(null);
  useLayoutEffect(() => {
    keyRef.current = onKeyDown;
    hiddenRef.current = () => {
      releaseKeys();
      if (!paused) togglePause();
    };
  });

  useEffect(() => {
    const keys = held.current;
    const release = () => {
      keys.clear();
      headingRef.current = { dx: 0, dy: 0 };
    };
    const onKey = (event) => keyRef.current(event);
    const onKeyUp = (event) => {
      if (!keys.delete(event.code)) return;
      let dx = 0;
      let dy = 0;
      for (const code of keys) {
        dx += ARROWS[code][0];
        dy += ARROWS[code][1];
      }
      headingRef.current = { dx, dy };
    };
    const onVisibility = () => document.hidden && hiddenRef.current();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", release);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  function pointOf(event) {
    const box = event.currentTarget.getBoundingClientRect();
    return view.toWorld(event.clientX - box.left, event.clientY - box.top);
  }

  /** Chuột phải (hoặc chạm) để chạy tới; bấm đúp chuột phải để lướt. */
  function onPointerDown(event) {
    event.preventDefault();
    if (!playing || (event.pointerType === "mouse" && event.button !== 2)) return;
    const point = pointOf(event);
    if (!point) return;
    battle.moveTo(point);
    view.marker(point);
    const double = event.timeStamp - lastRight.current < DOUBLE_CLICK_MS;
    lastRight.current = double ? -Infinity : event.timeStamp;
    if (double) castSkill("dash");
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <GameHeader
        title={GAME_TITLE}
        subtitle={t("Tứ bề thọ địch")}
        onExit={onExit}
        actions={
          <>
            <button
              type="button"
              className="gg-tool h-9 w-9"
              onMouseDown={keepFocus}
              onClick={togglePause}
              aria-label={paused ? t("Chơi tiếp") : t("Tạm dừng")}
              title={paused ? t("Chơi tiếp") : t("Tạm dừng")}
            >
              {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
            <button type="button" className="gg-tool h-9 w-9" onClick={onRestart} aria-label={t("Chơi lại từ đầu")} title={t("Chơi lại từ đầu")}>
              <RotateCcw className="h-4 w-4" />
            </button>
          </>
        }
      >
        <HudItem label={t("Đợt##game")}>{hud.wave}</HudItem>
        <HudItem label={t("Từ đã gõ")}>{hud.solved}</HudItem>
        <HudItem label={t("Điểm")}>{formatScore(hud.score)}</HudItem>
        <HudItem label={t("Chuỗi")}>x{hud.combo}</HudItem>
      </GameHeader>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
          <canvas
            ref={canvasRef}
            className="gg-wind-canvas absolute inset-0 h-full w-full touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={(event) => {
              const point = pointOf(event);
              aim.current = point;
              // Giữ chuột phải và kéo thì nhân vật chạy theo
              if (playing && point && event.buttons & 2) battle.moveTo(point);
            }}
            onPointerLeave={() => (aim.current = null)}
            onContextMenu={(event) => event.preventDefault()}
            role="img"
            aria-label={t("Chiến trường: {count} kẻ địch đang tiến đến", { count: hud.enemies })}
          />

          <div aria-live="polite">
            {banner ? (
              <p key={banner.key} className="gg-wind-banner" data-tone={banner.tone}>
                {banner.text}
              </p>
            ) : null}
          </div>

          {paused ? (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
              <div className="gg-dialog max-w-md p-5 text-center">
                <p className="font-display text-2xl font-bold uppercase">{t("Tạm dừng")}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button autoFocus type="button" className="gg-btn-primary px-5 py-2.5" onClick={togglePause}>
                    <Play className="h-4 w-4" />
                    {t("Chơi tiếp")}
                  </button>
                  <button type="button" className="gg-btn px-4 py-2.5" onClick={onRestart}>
                    <RotateCcw className="h-4 w-4" />
                    {t("Chơi lại")}
                  </button>
                  <button type="button" className="gg-btn px-4 py-2.5" onClick={onExit}>
                    <X className="h-4 w-4" />
                    {t("Thoát")}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5 border-t border-gg-border bg-gg-panel p-2 sm:px-4">
          <BattleHud hud={hud} onSkill={castSkill} onHint={hint} onShop={openShop} />
          <form
            className="mx-auto flex w-full max-w-3xl flex-col gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              submit(text, () => battle.confirm(text));
            }}
          >
            <TargetLine target={hud.target} showWord={showWord} />
            <input
              key={inputKey}
              ref={inputRef}
              // Đổi qua lại hai tên hiệu ứng để lần sai nào cũng rung lại
              className="gg-wind-field gg-wind-command"
              data-wrong={wrong ? wrong % 2 : undefined}
              value={text}
              lang={hud.target?.lang || undefined}
              placeholder={t("Gõ từ để tấn công...")}
              aria-label={t("Gõ từ để tấn công...")}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              readOnly={!playing}
              onCompositionStart={() => (composing.current = true)}
              onCompositionEnd={() => (composing.current = false)}
              onKeyDown={(event) => {
                // Enter để chốt chữ của bộ gõ thì không tính là tấn công
                if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
              }}
              onChange={(event) => onType(event.target.value)}
            />
          </form>
        </div>

        {shopping ? <ShopDialog hud={hud} intermission={intermission} onBuy={buy} onContinue={closeShop} /> : null}
      </div>
    </>
  );
}
