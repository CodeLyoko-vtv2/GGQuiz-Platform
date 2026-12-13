// Một trận đấu: sân Canvas, ô gõ lệnh bắn, HUD, phím tắt và màn múa bài.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, X } from "lucide-react";
import BattleHud from "./BattleHud";
import CardShowcase from "./CardShowcase";
import { SKILL_KEYS } from "./labels";
import useMission from "./useMission";
import GameHeader from "../bangbang/GameHeader";
import { keepFocus } from "../bangbang/controls";
import { MILESTONES, SKILL_IDS } from "../../../domain/valorantListen/config";
import { formatScore } from "../../../utils/gameRecords";
import { t } from "../../../i18n";

function HudItem({ label, children }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold tracking-widest text-gg-muted uppercase">{label}</p>
      <p className="font-display text-lg leading-6 font-bold tabular-nums">{children}</p>
    </div>
  );
}

export default function BattleScreen({ config, targets, rate, stereo, sprites, urls, onFinish, onRestart, onExit }) {
  const [paused, setPaused] = useState(false);
  const [aiming, setAiming] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(0);
  const [inputKey, setInputKey] = useState(0);
  const composing = useRef(false);
  const canvasRef = useRef(null);
  const inputRef = useRef(null);

  const { mission, hud, banner, reveal, showcase, actions, publish } = useMission({
    config,
    sprites,
    canvasRef,
    rate,
    stereo,
    frozen: paused || inspecting,
    halted: paused,
    onFinish,
  });

  const playing = !paused && !showcase && hud.phase === "playing";

  useEffect(() => {
    if (playing) inputRef.current?.focus({ preventScroll: true });
  }, [playing, inputKey]);

  function clearInput() {
    setText("");
    // Đang ghép chữ (Hangul, Kana, Pinyin) thì thay ô nhập để bộ gõ không chèn nốt chữ cũ
    if (composing.current) {
      composing.current = false;
      setInputKey((key) => key + 1);
    }
  }

  function fire(value, confirmed) {
    if (!playing || !value.trim()) return;
    const target = mission.resolve(value, confirmed);
    if (target !== null) {
      mission.shoot(target);
      clearInput();
    } else if (confirmed && hud.focus) {
      mission.mistake(value);
      setWrong((count) => count + 1);
    }
    publish();
  }

  const act = (run) => {
    if (!playing) return;
    run();
    publish();
  };
  const castSkill = (id) => act(() => mission.useSkill(id));
  const reload = () => act(() => mission.reload());
  const cycle = (step) => act(() => mission.cycleFocus(step));
  const replay = (id) => act(() => actions.replay(id));
  const jump = () => act(actions.jump);
  const strafe = (direction) => act(() => actions.strafe(direction));

  function toggleAim() {
    if (!playing) return;
    setAiming(!aiming);
    actions.aim(!aiming);
  }

  function togglePause() {
    // Đang xem bài thì trận đã đứng sẵn; tạm dừng rồi chơi tiếp sẽ bật lại giọng địch đè lên
    if (hud.phase !== "playing" || showcase) return;
    if (paused) actions.resumeVoice();
    else actions.pauseVoice();
    setPaused(!paused);
  }

  function openDeck() {
    if (playing && actions.inspect()) setInspecting(true);
  }

  function closeShowcase() {
    actions.closeShowcase();
    setInspecting(false);
    publish();
  }

  function onKeyDown(event) {
    const { code, altKey, ctrlKey, metaKey, shiftKey } = event;
    if (metaKey || event.isComposing) return;
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    // Ctrl + R là tải lại trang của trình duyệt: trong trận thì là thay đạn
    if (ctrlKey) {
      if (code !== "KeyR" || altKey) return;
      handled();
      if (!event.repeat) reload();
      return;
    }
    if (code === "Escape") {
      handled();
      if (showcase) closeShowcase();
      else togglePause();
      return;
    }
    if (code === "F2") {
      handled();
      if (inspecting) closeShowcase();
      else openDeck();
      return;
    }
    if (!playing) return;

    // Phím trần chỉ là lệnh khi đang đứng ở ô gõ trống, để không chen vào chữ đang gõ
    const atInput = event.target === inputRef.current;
    const free = (atInput && !text) || event.target === document.body;
    const skill = SKILL_IDS.find((id) => code === SKILL_KEYS[id].fn || (altKey && code === `Key${SKILL_KEYS[id].letter}`));
    if (skill) castSkill(skill);
    else if (code === "Tab" && !shiftKey) replay();
    else if (code === "ArrowUp") cycle(-1);
    else if (code === "ArrowDown") cycle(1);
    else if ((altKey && code === "KeyA") || (!altKey && free && code === "ArrowLeft")) strafe(-1);
    else if ((altKey && code === "KeyD") || (!altKey && free && code === "ArrowRight")) strafe(1);
    else if (code === "Space" && (altKey || free)) jump();
    else if (altKey && code === "KeyR") reload();
    else return;
    handled();
  }

  const keyRef = useRef(onKeyDown);
  useLayoutEffect(() => {
    keyRef.current = onKeyDown;
  });
  const hiddenRef = useRef(null);
  useLayoutEffect(() => {
    hiddenRef.current = () => {
      if (!paused) togglePause();
    };
  });

  useEffect(() => {
    const onKey = (event) => keyRef.current(event);
    const onVisibility = () => document.hidden && hiddenRef.current();
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  function onPointerDown(event) {
    event.preventDefault();
    if (event.button !== 0 || !playing) return;
    const box = event.currentTarget.getBoundingClientRect();
    const hit = actions.hitTest(event.clientX - box.left, event.clientY - box.top);
    if (hit?.speak) replay(hit.id);
    else if (hit) act(() => mission.focus(hit.id));
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <GameHeader
        title="Javalorant"
        subtitle="Chiến tuyến Valorant"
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
        <HudItem label={t("Hạ gục")}>
          {hud.kills}/{hud.total}
        </HudItem>
        <HudItem label={t("Điểm")}>{formatScore(hud.score)}</HudItem>
        <HudItem label={t("Chuỗi")}>x{hud.streak}</HudItem>
      </GameHeader>

      {/* Màn múa bài phủ cả sân lẫn bảng điều khiển để đủ chỗ trên điện thoại */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="gg-listen-progress" aria-hidden="true">
          <span style={{ width: `${(hud.kills / hud.total) * 100}%` }} />
          {Array.from({ length: MILESTONES - 1 }, (_, i) => (
            <i key={i} style={{ left: `${((i + 1) / MILESTONES) * 100}%` }} />
          ))}
        </div>

        <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 h-full w-full touch-none"
            onPointerDown={onPointerDown}
            onPointerMove={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              actions.point(((event.clientX - box.left) / box.width) * 2 - 1);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              toggleAim();
            }}
            role="img"
            aria-label={t("Chiến trường: {count} kẻ địch đang tiến đến", { count: hud.enemies })}
          />

          <div aria-live="polite">
            {banner ? (
              <p key={banner.key} className="gg-listen-banner" data-ace={banner.ace}>
                {banner.text}
              </p>
            ) : null}
            {reveal && !showcase ? (
              <p key={reveal.key} className="gg-listen-reveal" data-ok={reveal.ok}>
                <span className="font-bold">{reveal.ok ? "✓" : "✗"}</span> {reveal.entry.face.term.text}
                {" — "}
                {reveal.entry.face.definitions.map((definition) => definition.text).join(" · ")}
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

        <div className="flex flex-col gap-2 border-t border-gg-border bg-gg-panel p-2 sm:px-4">
          <form
            className="mx-auto flex w-full max-w-3xl items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              fire(text, true);
            }}
          >
            <button
              type="button"
              className="gg-tool h-11 shrink-0 gap-1.5 px-3 text-sm font-bold"
              onMouseDown={keepFocus}
              onClick={() => replay()}
              aria-label={t("Nghe lại (Tab)")}
              title={t("Nghe lại (Tab)")}
            >
              <Volume2 className="h-5 w-5" />
              <span className="hidden sm:inline">{t("Nghe lại")}</span>
              {hud.focus && Number.isFinite(hud.focus.replays) ? <span className="font-mono">×{hud.focus.replays}</span> : null}
            </button>
            <input
              key={inputKey}
              ref={inputRef}
              // Đổi qua lại hai tên hiệu ứng để lần sai nào cũng rung lại
              className="gg-listen-field gg-listen-command h-11"
              data-wrong={wrong ? wrong % 2 : undefined}
              value={text}
              lang={hud.focus?.lang || undefined}
              placeholder={t("Gõ đáp án để khai hỏa...")}
              aria-label={t("Gõ đáp án để khai hỏa...")}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              readOnly={!playing}
              onCompositionStart={() => (composing.current = true)}
              onCompositionEnd={() => (composing.current = false)}
              onKeyDown={(event) => {
                // Enter để chốt chữ của bộ gõ thì không tính là bắn
                if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
              }}
              onChange={(event) => {
                setText(event.target.value);
                setWrong(0);
                fire(event.target.value, false);
              }}
            />
            <button type="submit" className="gg-btn-primary h-11 shrink-0 px-4" onMouseDown={keepFocus}>
              {t("Bắn##nút")}
            </button>
          </form>
          <BattleHud
            hud={hud}
            urls={urls}
            aiming={aiming}
            onSkill={castSkill}
            onStrafe={strafe}
            onJump={jump}
            onAim={toggleAim}
            onReload={reload}
            onInspect={openDeck}
          />
        </div>

        {showcase ? (
          <CardShowcase {...showcase} cardBack={urls.cardBack} rate={rate} targets={targets} onClose={closeShowcase} />
        ) : null}
      </div>
    </>
  );
}
