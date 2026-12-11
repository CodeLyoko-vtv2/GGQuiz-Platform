import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Pause, Play, RotateCcw, Shield, Trophy, Volume2, VolumeX, X } from "lucide-react";
import CyberMatch from "./CyberMatch";
import GameCover from "./GameCover";
import GameResults from "./GameResults";
import SonarDefense from "./SonarDefense";
import TypeInvaders from "./TypeInvaders";
import VoiceBreaker from "./VoiceBreaker";
import { createSession, MAX_MULTIPLIER } from "./gameSession";
import { findVoiceLanguage } from "../ai/voiceLanguages";
import { ALL_TARGETS, definitionName } from "../../domain/cardLanguages";
import { prepareCards, withLanguages } from "../../utils/gameCards";
import { isMuted, playSound, setMuted, unlockAudio } from "../../utils/gameAudio";
import { formatScore, formatTime, loadRecords, saveRecord } from "../../utils/gameRecords";
import { stopSpeaking } from "../../utils/speech";

const PLAYERS = {
  "type-invaders": TypeInvaders,
  "cyber-match": CyberMatch,
  "sonar-defense": SonarDefense,
  "voice-breaker": VoiceBreaker,
};
const LANGUAGE_CHOICES = ["en", "vi", "ko", "ja", "zh", "fr", "es", "de", "pt", "ru", "th", "ar", "hi"];
const langKey = (setId) => `gg_game_lang_${setId}`;
const targetKey = (setId) => `gg_game_target_${setId}`;

// Cột định nghĩa để chơi: số thứ tự ngôn ngữ đích hoặc tất cả
function readTarget(setId, count) {
  try {
    const saved = localStorage.getItem(targetKey(setId));
    if (saved === ALL_TARGETS && count > 1) return ALL_TARGETS;
    const index = Number(saved);
    return Number.isInteger(index) && index >= 0 && index < count ? index : 0;
  } catch {
    return 0;
  }
}

function readLang(setId) {
  try {
    const saved = localStorage.getItem(langKey(setId));
    return LANGUAGE_CHOICES.includes(saved) ? saved : "auto";
  } catch {
    return "auto";
  }
}

function HudItem({ label, children }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold tracking-widest text-white/45 uppercase">{label}</p>
      <div className="font-display flex h-6 items-center justify-center text-lg font-bold tabular-nums">{children}</div>
    </div>
  );
}

// Bấm nút trên thanh trạng thái không lấy mất con trỏ của ô đang gõ
const keepFocus = (event) => event.preventDefault();

/** Không gian chơi toàn màn hình: thanh trạng thái, màn mở đầu, trận đấu và tổng kết. */
function GameArena({ game, setId, title, cards, sourceLanguage, targetLanguages = [""], isOwner, onExit, onSwitch }) {
  const [targetChoice, setTargetChoice] = useState(() => readTarget(setId, targetLanguages.length));
  // Chuỗi để làm phụ thuộc (mảng đổi tham chiếu sau mỗi lần vẽ)
  const targetList = targetLanguages.join(",");
  const prepared = useMemo(
    () => prepareCards(cards, targetList.split(","), targetChoice),
    [cards, targetList, targetChoice]
  );
  const autoLangs = useMemo(() => [...new Set(withLanguages(prepared).map((card) => card.lang))], [prepared]);
  const [langChoice, setLangChoice] = useState(() => readLang(setId));
  // Học phần đã khai báo Ngôn ngữ nguồn thì không cần đoán từ thuật ngữ
  const lang = langChoice === "auto" ? sourceLanguage || "auto" : langChoice;
  const playable = useMemo(() => withLanguages(prepared, lang), [prepared, lang]);
  const [run, setRun] = useState(null);
  const [hud, setHud] = useState(null);
  const [result, setResult] = useState(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [record, setRecord] = useState(() => loadRecords(setId)[game.id] || null);
  const rootRef = useRef(null);
  const primaryRef = useRef(null);
  const clockRef = useRef(null);
  const endTimer = useRef(0);
  const runCount = useRef(0);

  const Player = PLAYERS[game.id];
  const enough = playable.length >= 2;
  const playing = Boolean(run) && !result;

  useEffect(() => {
    const root = document.getElementById("root");
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    if (root) root.inert = true;
    document.body.style.overflow = "hidden";
    primaryRef.current?.focus({ preventScroll: true });
    return () => {
      if (root) root.inert = false;
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
      clearTimeout(endTimer.current);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      onExit();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onExit]);

  // Bàn phím ảo che mất đáy màn hình: co đấu trường theo phần còn nhìn thấy
  useEffect(() => {
    const viewport = window.visualViewport;
    const node = rootRef.current;
    if (!viewport || !node) return undefined;
    const fit = () => {
      const zoomed = viewport.scale > 1.05;
      node.style.height = zoomed ? "" : `${viewport.height}px`;
      node.style.top = zoomed ? "" : `${viewport.offsetTop}px`;
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, []);

  useEffect(() => {
    run?.session.setPaused(paused);
  }, [run, paused]);

  useEffect(() => {
    if (!playing) return undefined;
    const onVisibility = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [playing]);

  function handleFinish(summary, delay) {
    const saved = saveRecord(setId, game.id, {
      score: summary.score,
      accuracy: summary.accuracy ?? 0,
      maxCombo: summary.maxCombo,
      timeMs: summary.completed ? summary.timeMs : null,
    });
    if (!saved.saved) toast.error("Trình duyệt không cho lưu nên kỷ lục trận này không được giữ lại.");
    setRecord(loadRecords(setId)[game.id] || null);
    // Chờ hiệu ứng cuối chạy xong rồi mới hiện bảng tổng kết
    endTimer.current = setTimeout(() => {
      playSound(summary.completed ? "win" : "lose");
      setResult({ ...summary, record: saved });
      setPaused(false);
    }, delay * 1000);
  }

  function start() {
    clearTimeout(endTimer.current);
    stopSpeaking();
    unlockAudio();
    playSound("start");
    document.activeElement?.blur();
    runCount.current += 1;
    const session = createSession({ shields: game.shields, onChange: setHud, onFinish: handleFinish });
    setHud({ score: 0, combo: 0, shields: game.shields, wave: 1, waves: 1 });
    setResult(null);
    setPaused(false);
    setRun({ id: runCount.current, session });
  }

  function toggleMute() {
    setMuted(!muted);
    setMutedState(!muted);
  }

  function chooseTarget(value) {
    setTargetChoice(value === ALL_TARGETS ? ALL_TARGETS : Number(value));
    try {
      localStorage.setItem(targetKey(setId), value);
    } catch (error) {
      console.warn("Không lưu được ngôn ngữ định nghĩa của trò chơi:", error);
    }
  }

  function chooseLang(value) {
    setLangChoice(value);
    try {
      localStorage.setItem(langKey(setId), value);
    } catch (error) {
      console.warn("Không lưu được ngôn ngữ của học phần:", error);
    }
  }

  let body;
  if (!enough) {
    body = (
      <div className="gg-grid flex h-full items-center justify-center overflow-y-auto p-5">
        <div className="gg-panel-dark max-w-md p-6 text-center">
          <h3 className="font-display text-2xl font-bold">Cần thêm thuật ngữ để chơi</h3>
          <p className="mt-2 text-sm text-white/70">
            Trò chơi cần ít nhất 2 thuật ngữ có kèm định nghĩa hoặc hình ảnh, học phần này hiện có {playable.length}.{" "}
            {isOwner
              ? "Bạn hãy thêm ít nhất 2 thuật ngữ rồi quay lại chơi nhé!"
              : "Bạn có thể chọn học phần khác, hoặc nhờ tác giả bổ sung thêm thuật ngữ."}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {isOwner ? (
              <Link ref={primaryRef} to={`/edit-set/${setId}`} className="gg-arena-button" data-primary>
                Thêm thuật ngữ
              </Link>
            ) : null}
            <button ref={isOwner ? undefined : primaryRef} type="button" className="gg-arena-button" onClick={onExit}>
              Quay về học phần
            </button>
          </div>
        </div>
      </div>
    );
  } else if (result) {
    body = <GameResults game={game} result={result} onReplay={start} onSwitch={onSwitch} onExit={onExit} />;
  } else if (run) {
    body = <Player key={run.id} cards={playable} session={run.session} paused={paused} clockRef={clockRef} />;
  } else {
    body = (
      <div className="gg-grid h-full overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-3 p-4 sm:p-6">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div className="aspect-video self-start overflow-hidden border" style={{ borderColor: game.color }}>
              <GameCover gameId={game.id} className="h-full w-full" />
            </div>
            <div className="gg-panel-dark p-4">
              <h3 className="font-display text-2xl font-bold">{game.subtitle}</h3>
              <p className="mt-0.5 text-sm break-words text-white/55">
                {title} · {playable.length} thuật ngữ
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-white/85">
                {game.rules.map((rule) => (
                  <li key={rule} className="flex gap-2">
                    <span style={{ color: game.color }}>▸</span>
                    {rule}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-white/50">{game.controls}</p>
            </div>
          </div>

          <div className="gg-panel-dark flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
            {targetLanguages.length > 1 ? (
              <label className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-white/60">Định nghĩa để luyện</span>
                <select
                  value={targetChoice}
                  onChange={(event) => chooseTarget(event.target.value)}
                  className="max-w-full border px-2 py-1.5 text-sm"
                  style={{ background: "#171a31", color: "#eef0ff", borderColor: "#3b3f70" }}
                >
                  {targetLanguages.map((code, index) => (
                    <option key={index} value={index}>
                      {definitionName(code, index, targetLanguages.length)}
                    </option>
                  ))}
                  <option value={ALL_TARGETS}>Tất cả ngôn ngữ</option>
                </select>
              </label>
            ) : null}
            <label className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-white/60">Giọng đọc và nhận diện</span>
              <select
                value={langChoice}
                onChange={(event) => chooseLang(event.target.value)}
                className="max-w-full border px-2 py-1.5 text-sm"
                style={{ background: "#171a31", color: "#eef0ff", borderColor: "#3b3f70" }}
              >
                <option value="auto">
                  {sourceLanguage
                    ? `Theo học phần (${findVoiceLanguage(sourceLanguage).name})`
                    : `Tự động (${autoLangs.map((code) => findVoiceLanguage(code).name).join(", ")})`}
                </option>
                {LANGUAGE_CHOICES.map((code) => (
                  <option key={code} value={code}>
                    {findVoiceLanguage(code).name}
                  </option>
                ))}
              </select>
            </label>
            <p className="flex items-center gap-1.5 text-sm text-white/60">
              <Trophy className="h-4 w-4 text-[#fbbf24]" />
              {record ? (
                <span>
                  Kỷ lục: <b className="text-white">{formatScore(record.score)}</b> điểm
                  {game.shields === null && record.timeMs ? ` · ${formatTime(record.timeMs)}` : ""} · {record.plays} lượt
                  chơi
                </span>
              ) : (
                <span>Chưa có kỷ lục cho học phần này</span>
              )}
            </p>
          </div>

          {/* Màn nhỏ: ghim hàng nút ở đáy để không phải cuộn mới thấy nút Bắt đầu */}
          <div className="sticky bottom-0 -mx-4 flex flex-wrap justify-center gap-3 bg-[#0b0c16] px-4 py-2 sm:static sm:mx-0 sm:bg-transparent sm:p-0">
            <button ref={primaryRef} type="button" className="gg-arena-button !px-10 !py-3 text-lg" data-primary onClick={start}>
              <Play className="h-5 w-5" /> Bắt đầu
            </button>
            <button type="button" className="gg-arena-button" onClick={onExit}>
              Quay về học phần
            </button>
          </div>
        </div>
      </div>
    );
  }

  return createPortal(
    <div
      ref={rootRef}
      className="gg-arena fixed inset-x-0 top-0 z-[100] flex h-dvh flex-col"
      data-paused={paused}
      data-game={game.id}
      role="dialog"
      aria-modal="true"
      aria-label={`${game.name} — ${game.skill}`}
    >
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--arena-line)] bg-[#10122a] px-3 py-2 sm:px-4">
        <div className="mr-auto flex min-w-0 flex-1 items-center gap-2.5 md:flex-none">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center text-[#121216]" style={{ background: game.color }}>
            <game.icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display truncate text-lg leading-tight font-bold">{game.name}</h2>
            <p className="truncate text-[10px] font-bold tracking-widest uppercase" style={{ color: game.color }}>
              {game.skill}
            </p>
          </div>
        </div>

        {run && hud ? (
          <div className="order-last flex w-full items-center justify-around gap-3 md:order-none md:mr-auto md:w-auto md:gap-8">
            <HudItem label="Đợt">
              {hud.wave}/{hud.waves}
            </HudItem>
            <HudItem label="Điểm">{formatScore(hud.score)}</HudItem>
            <HudItem label="Combo">
              <span style={hud.combo > 1 ? { color: "#fbbf24" } : undefined}>
                x{Math.min(MAX_MULTIPLIER, Math.max(1, hud.combo))}
              </span>
            </HudItem>
            {game.shields === null ? (
              <HudItem label="Thời gian">
                <span key={run.id} ref={clockRef}>
                  00:00.00
                </span>
              </HudItem>
            ) : (
              <HudItem label="Lá chắn">
                <span className="flex gap-1" role="img" aria-label={`Còn ${hud.shields} lá chắn`}>
                  {Array.from({ length: game.shields }, (_, i) => (
                    <Shield
                      key={i}
                      className="h-4 w-4"
                      style={{ color: i < hud.shields ? "#34f5a0" : "#4b4f6e" }}
                      fill={i < hud.shields ? "currentColor" : "none"}
                    />
                  ))}
                </span>
              </HudItem>
            )}
          </div>
        ) : null}

        <div className="flex gap-1.5">
          <button
            type="button"
            className="gg-hud-button"
            onMouseDown={keepFocus}
            onClick={toggleMute}
            aria-pressed={muted}
            aria-label={muted ? "Bật hiệu ứng âm thanh" : "Tắt hiệu ứng âm thanh"}
            title={muted ? "Bật hiệu ứng âm thanh" : "Tắt hiệu ứng âm thanh"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {playing ? (
            <>
              <button
                type="button"
                className="gg-hud-button"
                onMouseDown={keepFocus}
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Chơi tiếp" : "Tạm dừng"}
                title={paused ? "Chơi tiếp" : "Tạm dừng"}
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                className="gg-hud-button"
                onMouseDown={keepFocus}
                onClick={start}
                aria-label="Chơi lại từ đầu"
                title="Chơi lại từ đầu"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </>
          ) : null}
          <button type="button" className="gg-hud-button" onClick={onExit} aria-label="Thoát (ESC)" title="Thoát (ESC)">
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">ESC</span>
          </button>
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        {body}
        {paused && playing ? (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-[#0b0c16]/[0.97] p-4">
            <p className="font-display text-4xl font-bold uppercase">Tạm dừng</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button autoFocus type="button" className="gg-arena-button" data-primary onClick={() => setPaused(false)}>
                <Play className="h-4 w-4" /> Chơi tiếp
              </button>
              <button type="button" className="gg-arena-button" onClick={start}>
                <RotateCcw className="h-4 w-4" /> Chơi lại
              </button>
              <button type="button" className="gg-arena-button" onClick={onExit}>
                <X className="h-4 w-4" /> Thoát
              </button>
            </div>
          </div>
        ) : null}
      </main>
    </div>,
    document.body
  );
}

export default GameArena;
