import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Pause, Play, RotateCcw, X } from "lucide-react";
import useSpeechRecognizer from "../useSpeechRecognizer";
import { ItemBar, SquadBar } from "./CommandDock";
import { keepFocus } from "./controls";
import GameHeader from "./GameHeader";
import { answerName } from "./labels";
import useBattle from "./useBattle";
import VoiceRadar from "./VoiceRadar";
import { speechLocale } from "../../../data/languages";
import { ITEM_IDS, ITEM_KEYS } from "../../../domain/bangbang/config";
import { findTarget, nearMiss, scanSegment, tailAfter } from "../../../domain/bangbang/speechMatch";
import { stripTags } from "../../../utils/gameCards";
import { formatScore } from "../../../utils/gameRecords";
import { speakText, stopSpeaking } from "../../../utils/speech";
import { msg, t } from "../../../i18n";

const MIC_BROKEN = ["denied", "unsupported", "error"];
const DIGITS = ["Digit1", "Digit2", "Digit3", "Digit4"];
const keyCode = (letter) => `Key${letter.toUpperCase()}`;

// Lời khen khi bắn trúng, đổi luân phiên theo số từ đã dùng để không lặp một câu
const PRAISES = [msg("Chuẩn rồi!"), msg("Phát âm tốt lắm!"), msg("Trúng đích!"), msg("Quá đỉnh!"), msg("Nghe rõ từng chữ!")];
const praise = (seed) => t(PRAISES[seed % PRAISES.length]);
const encouragement = (heard) => t("Suýt trúng rồi! Mình nghe “{heard}”, nói chậm và rõ hơn chút nhé", { heard });

function HudItem({ label, children }) {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold tracking-widest text-gg-muted uppercase">{label}</p>
      <p className="font-display text-lg leading-6 font-bold tabular-nums">{children}</p>
    </div>
  );
}

function Overlay({ title, detail, children }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 p-4">
      <div className="gg-dialog max-w-md p-5 text-center">
        <p className="font-display text-2xl font-bold uppercase">{title}</p>
        {detail ? <p className="mt-2 text-sm text-gg-muted">{detail}</p> : null}
        <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </div>
  );
}

function micProblem(status, error) {
  if (status === "unsupported") return t("Trình duyệt này không nhận diện giọng nói. Hãy dùng Chrome hoặc Edge.");
  if (status === "denied") return t("Micro đang bị chặn. Hãy cho phép micro ở thanh địa chỉ rồi thử lại.");
  return t("Không nghe được (mã lỗi: {code}). Kiểm tra micro và mạng rồi thử lại.", { code: error });
}

/** Một trận đấu: sân Canvas, thanh trạng thái, tuyệt chiêu, vật phẩm và khu nghe giọng nói. */
export default function BattleScreen({ config, targets, mode, sprites, onFinish, onRestart, onExit }) {
  const [paused, setPaused] = useState(false);
  const [micReady, setMicReady] = useState(false);
  const [heard, setHeard] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [chosenLang, setChosenLang] = useState("");
  const [hint, setHint] = useState(null);
  const canvasRef = useRef(null);
  const consumed = useRef(new Map());
  const speech = useRef(0);
  const running = useRef(false);

  // Các ngôn ngữ có thể phải nói (chỉ chế độ "bất kỳ" mới cho chọn)
  const micLangs = useMemo(
    () => (mode === "any" ? [...new Set(config.entries.flatMap((entry) => entry.answers.map((answer) => answer.lang)))] : []),
    [config, mode]
  );

  const view = {
    promptOf: (enemy, battle) => battle.entryOf(enemy).prompt,
    badgeOf: (enemy, battle) => {
      const parts = [];
      if (enemy.type === "boss") parts.push(t("Lõi {left}/{total}", { left: enemy.words.length - enemy.wordIndex, total: enemy.words.length }));
      const answers = battle.answersOf(enemy);
      const names = answers.map((answer) => answerName(answer, targets)).join(" / ");
      const total = battle.entryOf(enemy).answers.length;
      if (mode === "sequence" && total > 1) parts.push(`${names} ${enemy.stage + 1}/${total}`);
      else if (mode === "any" || enemy.type === "boss") parts.push(names);
      return parts.join(" · ");
    },
  };

  const { battle, hud, hitTest, publish } = useBattle({ config, sprites, canvasRef, runningRef: running, paused, view, onFinish });

  const enemy = hud.focus ? battle.state.enemies.find((item) => item.id === hud.focus.id) : null;
  const answers = enemy ? battle.answersOf(enemy) : config.entries[0].answers;
  const micLang = (mode === "any" ? (micLangs.includes(chosenLang) ? chosenLang : micLangs[0]) : answers[0].lang) || "en";
  /** Bắn vào kẻ địch khớp một trong các cách hiểu. */
  function attack(transcripts) {
    const candidates = battle.targets().map((item) => ({
      id: item.id,
      texts: battle.answersOf(item).map((answer) => answer.text),
      urgency: item.y,
    }));
    const target = findTarget(transcripts, candidates);
    return Boolean(target) && battle.answer(target.id);
  }

  /** Câu cuối không trúng ai nhưng gần đúng một đáp án: động viên nói lại thay vì im lặng. */
  function encourage(alternatives, used) {
    const rest = alternatives.map((text) => tailAfter(text, used)).filter(Boolean);
    if (!rest.length) return;
    const candidates = battle.targets().map((item) => ({ id: item.id, texts: battle.answersOf(item).map((answer) => answer.text) }));
    const near = nearMiss(rest, candidates);
    setHint(near ? { tone: "near", text: encouragement(rest[0]) } : null);
  }

  function onHeard({ segments }) {
    if (!running.current) return;
    for (const { key, final, alternatives } of segments) {
      if (!alternatives.length) continue;
      setHeard(alternatives[0]);
      const used = consumed.current.get(key) || 0;
      const next = scanSegment(alternatives, used, attack);
      consumed.current.set(key, next);
      if (next > used) setHint({ tone: "hit", text: praise(next) });
      else if (final) encourage(alternatives, next);
    }
    publish();
  }

  const active = !paused && !speaking && !hud.over;
  const { status, error, getLevel, retry } = useSpeechRecognizer({
    active,
    meter: true,
    lang: speechLocale(micLang),
    resetKey: "",
    onResult: onHeard,
  });

  const micBroken = MIC_BROKEN.includes(status);
  if (status === "listening" && !micReady) setMicReady(true);
  const waitingMic = !micReady && !micBroken;
  const simulate = !paused && !micBroken && !waitingMic;

  useLayoutEffect(() => {
    running.current = simulate;
  });

  function listen(id = battle.state.focusId) {
    const item = battle.state.enemies.find((candidate) => candidate.id === id);
    if (!item) return;
    const all = battle.answersOf(item);
    const answer = all.find((entry) => entry.lang === micLang) || all[0];
    battle.askedForHelp(id);
    speech.current += 1;
    const mine = speech.current;
    setSpeaking(true);
    speakText(stripTags(answer.text), { lang: answer.lang || "auto" })
      .catch((reason) => toast.error(reason.message))
      .finally(() => {
        if (speech.current === mine) setSpeaking(false);
      });
  }

  const act = (run) => {
    if (!running.current) return;
    run();
    publish();
  };
  const ultimate = (slot) => act(() => battle.castUltimate(slot));
  const activate = (id) => act(() => battle.activateItem(id));
  const nextTarget = (step = 1) => act(() => battle.cycleFocus(step));

  function onKeyDown(event) {
    if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || !running.current) return;
    if (event.altKey) return;
    const slot = DIGITS.indexOf(event.code);
    const item = ITEM_IDS.find((id) => keyCode(ITEM_KEYS[id]) === event.code);
    if (slot >= 0) ultimate(slot);
    else if (item) activate(item);
    else if (event.code === "KeyH") listen();
    else if (event.code === "ArrowRight") nextTarget();
    else if (event.code === "ArrowLeft") nextTarget(-1);
    else return;
    event.preventDefault();
  }

  const keyRef = useRef(onKeyDown);
  useLayoutEffect(() => {
    keyRef.current = onKeyDown;
  });

  useEffect(() => {
    const onKey = (event) => keyRef.current(event);
    const onVisibility = () => document.hidden && setPaused(true);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      stopSpeaking();
    };
  }, []);

  function onPointerDown(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const hit = hitTest(event.clientX - box.left, event.clientY - box.top);
    if (!hit) return;
    event.preventDefault();
    if (hit.speak) listen(hit.id);
    else act(() => battle.focus(hit.id));
  }

  const timers = [
    hud.shield ? t("Khiên {seconds}s", { seconds: hud.shield }) : "",
    hud.freeze ? t("Đóng băng {seconds}s", { seconds: hud.freeze }) : "",
    hud.boost ? t("Hỏa lực x2 {seconds}s", { seconds: hud.boost }) : "",
  ].filter(Boolean);

  return (
    <>
      <GameHeader
        onExit={onExit}
        actions={
          <>
            <button
              type="button"
              className="gg-tool h-9 w-9"
              onMouseDown={keepFocus}
              onClick={() => setPaused((value) => !value)}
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
        <HudItem label={t("Đợt")}>
          {hud.wave}/{hud.waves}
        </HudItem>
        <HudItem label={t("Điểm")}>{formatScore(hud.score)}</HudItem>
        <HudItem label="Combo">x{Math.max(1, hud.combo)}</HudItem>
        <HudItem label={t("Tường")}>
          <span className={hud.wallHp <= 35 ? "text-gg-danger-text" : undefined}>{hud.wallHp}%</span>
        </HudItem>
      </GameHeader>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full touch-none"
          onPointerDown={onPointerDown}
          role="img"
          aria-label={t("Chiến trường: {count} kẻ địch đang tiến đến", { count: battle.state.enemies.length })}
        />
        {timers.length ? (
          <p className="pointer-events-none absolute top-2 right-2 bg-black/70 px-2 py-1 text-xs font-bold text-white">{timers.join(" · ")}</p>
        ) : null}
        {paused ? (
          <Overlay title={t("Tạm dừng")}>
            <button autoFocus type="button" className="gg-btn-primary px-5 py-2.5" onClick={() => setPaused(false)}>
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
          </Overlay>
        ) : micBroken || waitingMic ? (
          <Overlay
            title={micBroken ? t("Micro chưa dùng được") : t("Đang chờ micro...")}
            detail={micBroken ? micProblem(status, error) : t("Hãy bấm Cho phép khi trình duyệt hỏi quyền dùng micro.")}
          >
            {micBroken && status !== "unsupported" ? (
              <button type="button" className="gg-btn-primary px-4 py-2" onClick={retry}>
                {t("Thử lại")}
              </button>
            ) : null}
            <button type="button" className="gg-btn px-4 py-2" onClick={onExit}>
              <X className="h-4 w-4" />
              {t("Thoát")}
            </button>
          </Overlay>
        ) : null}
      </div>

      <div className="gg-bang-dock">
        <SquadBar squad={config.squad} tanks={hud.tanks} hasEnemies={hud.hasEnemies} onUltimate={ultimate} />
        <VoiceRadar
          status={status}
          getLevel={getLevel}
          micLang={micLang}
          micLangs={micLangs}
          onMicLang={setChosenLang}
          speaking={speaking}
          heard={heard}
          hint={hint}
          target={
            enemy
              ? { prompt: battle.entryOf(enemy).prompt.text, answerNames: answers.map((answer) => answerName(answer, targets)).join(" / ") }
              : null
          }
          onNext={() => nextTarget()}
          onListen={() => listen()}
        />
        <ItemBar items={hud.items} onItem={activate} />
      </div>
    </>
  );
}
