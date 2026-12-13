// Một ván đấu: thanh Điểm Gốc, bàn đấu, bài trên tay, quái thú hỗ trợ, phím tắt và tạm dừng.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Eye, Pause, Play, RotateCcw, Volume2, X } from "lucide-react";
import CutIn from "./CutIn";
import DuelHand from "./DuelHand";
import DuelTable from "./DuelTable";
import LpMeter from "./LpMeter";
import NoticeBoard from "./NoticeBoard";
import { MonsterArt } from "./MonsterCard";
import SealAltar from "./SealAltar";
import useDuel from "./useDuel";
import { GAME_TITLE, MONSTER_TEXT } from "./labels";
import GameHeader from "../bangbang/GameHeader";
import { keepFocus } from "../bangbang/controls";
import { fieldLabel } from "../bangbang/labels";
import { DIFFICULTIES } from "../../../domain/magicDuel/config";
import { formatScore } from "../../../utils/gameRecords";
import { speakText } from "../../../utils/speech";
import { stripTags } from "../../../domain/answerText";
import { t } from "../../../i18n";

const SUPPORT_KEYS = ["KeyQ", "KeyW", "KeyE"];

function HudItem({ label, children }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold tracking-widest text-gg-muted uppercase">{label}</p>
      <p className="font-display text-lg leading-6 font-bold tabular-nums">{children}</p>
    </div>
  );
}

function ZoomDialog({ zoom, seconds, onClose }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="gg-dialog w-full max-w-lg p-5" role="dialog" aria-label={zoom.label} onClick={(event) => event.stopPropagation()}>
        <p className="text-xs font-bold tracking-widest text-gg-muted uppercase">{zoom.label}</p>
        <p className="mt-2 max-h-[45vh] overflow-y-auto text-xl leading-relaxed break-words">{zoom.text}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-sm text-gg-muted">{seconds === null ? "" : t("Còn {seconds} giây", { seconds })}</span>
          <span className="flex gap-2">
            {zoom.speakable ? (
              <button type="button" className="gg-btn px-3 py-2" onClick={() => speakText(stripTags(zoom.text), { lang: zoom.lang || "auto" }).catch(() => {})}>
                <Volume2 className="h-4 w-4" />
                {t("Nghe phát âm")}
              </button>
            ) : null}
            <button type="button" autoFocus className="gg-btn-primary px-4 py-2" onClick={onClose}>
              {t("Đóng")}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

export default function DuelScreen({ config, seat, foes, sourceLanguage, targets, onFinish, onRestart, onExit }) {
  const [paused, setPaused] = useState(false);
  const [zoom, setZoom] = useState(null);
  const duel = useDuel({ config, paused, onFinish });
  const { view, cut, notice, hit } = duel;
  const over = view.phase === "won" || view.phase === "lost";
  // Đang tạm dừng, cắt cảnh hoặc chờ đọc thông báo thì bàn đấu đứng yên
  const held = paused || Boolean(cut) || Boolean(notice);
  const answering = view.phase === "answer" && !held;
  // Đánh bài được cả lúc máy đang chia (đề đã hiện trên bàn)
  const playable = (view.phase === "answer" || view.phase === "deal") && !held;
  const ownLabel = fieldLabel(seat, sourceLanguage, targets);
  // Lá trên tay hẹp và cùng một cửa nên bỏ tên ngôn ngữ cho khỏi bị cắt
  const ownShortLabel = fieldLabel(seat, "", targets.map(() => ""));

  const togglePause = () => {
    if (over) return;
    setZoom(null);
    setPaused((value) => !value);
  };

  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    const { code } = event;
    const handled = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (code === "Escape") {
      handled();
      if (zoom) setZoom(null);
      else togglePause();
    } else if ((cut || notice) && !paused && (code === "Enter" || code === "Space")) {
      handled();
      if (event.repeat) return;
      if (cut) duel.skipCut();
      else duel.skipNotice();
    } else if (!paused && !zoom && view.phase !== "answer" && view.phase !== "deal" && (code === "Enter" || code === "Space")) {
      // Đang đứng trên một nút thì để phím bấm nút đó
      if (event.target.closest?.("button")) return;
      handled();
      if (!event.repeat) duel.skipHold();
    } else if (playable && !zoom && !event.repeat) {
      const number = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
      if (number) {
        handled();
        const card = view.hand[(Number(number) + 9) % 10];
        if (card) duel.play(card.uid);
      } else if (SUPPORT_KEYS.includes(code)) {
        handled();
        duel.useSupport(SUPPORT_KEYS.indexOf(code));
      } else if (code === "KeyZ") {
        handled();
        duel.useEye();
      }
    }
  }

  const keyRef = useRef(onKeyDown);
  const hiddenRef = useRef(null);
  useLayoutEffect(() => {
    keyRef.current = onKeyDown;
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

  return (
    <>
      <GameHeader
        title={GAME_TITLE}
        subtitle={t("Tiến Lên thần thú")}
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
        <HudItem label={t("Lượt")}>{view.turn}</HudItem>
        <HudItem label={t("Còn lại")}>{view.left}</HudItem>
        <HudItem label={t("Chuỗi")}>x{view.combo}</HudItem>
        <HudItem label={t("Điểm")}>{formatScore(view.score)}</HudItem>
      </GameHeader>

      {/* Đổi tên hiệu ứng qua lại để lần trúng đòn nào cũng rung lại */}
      {/* data-frozen: tạm dừng hoặc đang cắt cảnh thì hiệu ứng mảnh phong ấn đứng chờ */}
      <div className="gg-duel relative flex min-h-0 flex-1 flex-col" data-hit={hit ? hit % 2 : undefined} data-frozen={paused || cut ? true : undefined}>
        <div className="flex items-center border-b border-gg-border bg-gg-panel px-3 py-1.5">
          <LpMeter value={view.lp} start={view.startLp} />
        </div>

        <div className="gg-duel-board">
          <div
            className="gg-duel-arena"
            onClick={(event) => {
              if (!event.target.closest("button")) duel.skipHold();
            }}
          >
            <DuelTable
              view={view}
              foes={foes}
              sourceLanguage={sourceLanguage}
              targets={targets}
              dealGap={DIFFICULTIES[config.difficulty].dealMs}
              hidden={Boolean(cut) && view.phase === "deal"}
              onZoom={setZoom}
            />
          </div>
          <SealAltar count={view.pieces} />
        </div>

        <div className="flex flex-col gap-1 border-t border-gg-border bg-gg-panel px-2 pt-1.5 sm:flex-row sm:items-end sm:px-3">
          <div className="flex shrink-0 items-center justify-center gap-1.5 sm:w-40 sm:flex-col sm:items-stretch sm:self-center">
            {view.supports.map((id, index) => (
              <button
                key={`${id}-${index}`}
                type="button"
                className="gg-tool gg-duel-support"
                onMouseDown={keepFocus}
                onClick={() => duel.useSupport(index)}
                disabled={!answering}
                title={MONSTER_TEXT[id].effect}
              >
                <span className="gg-duel-support__art">
                  <MonsterArt id={id} />
                </span>
                <span className="hidden min-w-0 flex-1 truncate text-left text-xs font-bold sm:block">{MONSTER_TEXT[id].name}</span>
                <span className="sr-only sm:hidden">{MONSTER_TEXT[id].name}</span>
                <kbd>{SUPPORT_KEYS[index].slice(3)}</kbd>
              </button>
            ))}
            <button type="button" className="gg-tool gg-duel-support" onMouseDown={keepFocus} onClick={duel.useEye} disabled={!answering || view.eyeUsed} title={t("Soi đúng lá cần đánh, mỗi ván một lần")}>
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-left text-xs font-bold">{t("Cổ Nhãn")}</span>
              <kbd>Z</kbd>
            </button>
          </div>
          <DuelHand view={view} label={ownLabel} shortLabel={ownShortLabel} wrongUid={duel.wrongUid} onPlay={duel.play} onZoom={setZoom} />
        </div>

        {zoom ? (
          <ZoomDialog zoom={zoom} seconds={view.phase === "answer" ? Math.max(0, Math.ceil((view.limit - view.elapsed) / 1000)) : null} onClose={() => setZoom(null)} />
        ) : null}
        {cut && !paused ? <CutIn cut={cut} onSkip={duel.skipCut} /> : null}
        {notice && !cut && !paused ? <NoticeBoard lines={notice} onSkip={duel.skipNotice} /> : null}
        {paused ? (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
            <div className="gg-dialog max-w-md p-5 text-center">
              <p className="font-display text-2xl font-bold uppercase">{t("Tạm dừng")}</p>
              <p className="mt-1 text-sm text-gg-muted">{t("Phím 1–9: đánh lá · Q W E: gọi quái thú · Z: Cổ Nhãn")}</p>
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
    </>
  );
}
