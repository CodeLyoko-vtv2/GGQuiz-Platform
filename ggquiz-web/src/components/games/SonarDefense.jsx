import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import Burst from "./Burst";
import CardImage from "./CardImage";
import useGameLoop from "./useGameLoop";
import { buildWaves, pickOptions, sameAnswer, stripTags } from "../../utils/gameCards";
import { playSound } from "../../utils/gameAudio";
import { prefetchSpeech, speakText, stopSpeaking } from "../../utils/speech";

const RATES = [0.8, 1, 1.2];
const RADAR_GAP = 44; // vạch radar cách đáy chừng này

/** Nghe phát âm (không thấy chữ) rồi bắn viên nang mang nghĩa đúng (kỹ năng nghe). */
function SonarDefense({ cards, session, paused }) {
  const [turns] = useState(() =>
    buildWaves(cards, { size: 6 }).flatMap((wave, number) => wave.map((card) => ({ card, wave: number })))
  );
  const waveCount = turns[turns.length - 1].wave + 1;
  const [turn, setTurn] = useState(null);
  const [rate, setRate] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [silent, setSilent] = useState(false);
  const [bursts, setBursts] = useState([]);
  const fieldRef = useRef(null);
  const capsules = useRef([]);
  const wasPaused = useRef(false);
  const world = useRef({ index: -1, y: 0, phase: "idle", voice: 0, rate: 1, serial: 0, silent: false });

  const after = useGameLoop(frame, !paused);

  function place() {
    const field = fieldRef.current;
    if (!field) return;
    for (const node of capsules.current) {
      if (!node) continue;
      const travel = Math.max(0, field.clientHeight - node.offsetHeight - RADAR_GAP - 8);
      node.style.transform = `translateY(${world.current.y * travel}px)`;
    }
  }

  function beginFall(index) {
    const w = world.current;
    if (w.index !== index || w.phase !== "tuning") return;
    w.phase = "falling";
    setTurn((current) => current && { ...current, phase: "falling" });
  }

  function markSilent(value) {
    world.current.silent = value;
    setSilent(value);
  }

  function say(card, onStart) {
    const w = world.current;
    w.voice += 1;
    const voice = w.voice;
    setSpeaking(true);
    speakText(stripTags(card.term), { lang: card.lang, rate: w.rate, onStart })
      .then((ok) => {
        if (w.voice === voice && !ok) markSilent(true);
      })
      .catch((error) => {
        console.warn("Không phát được âm thanh:", error);
        if (w.voice === voice) markSilent(true);
      })
      .finally(() => {
        if (w.voice === voice) setSpeaking(false);
      });
  }

  function startTurn(index) {
    if (session.isOver()) return;
    if (index >= turns.length) {
      session.finish({ completed: true });
      return;
    }
    const { card, wave } = turns[index];
    Object.assign(world.current, { index, y: 0, phase: "tuning" });
    capsules.current = [];
    markSilent(false);
    setTurn({ index, card, options: pickOptions(card, cards, 4), phase: "tuning", chosen: null, outcome: null });
    session.setWave(wave + 1, waveCount);
    // Giữ sẵn âm thanh của từ này (để nghe lại ngay) và của từ kế tiếp
    prefetchSpeech(stripTags(card.term), card.lang);
    const next = turns[index + 1]?.card;
    if (next) prefetchSpeech(stripTags(next.term), next.lang);
    say(card, () => beginFall(index));
    // Máy chủ giọng đọc chậm thì vẫn cho viên nang rơi, không để treo lượt
    after(1.5, () => beginFall(index));
  }

  function replay() {
    if (!turn || paused || session.isOver() || turn.phase === "reveal") return;
    markSilent(false);
    say(turn.card, () => beginFall(turn.index));
  }

  function explode(lane) {
    const node = capsules.current[lane];
    const field = fieldRef.current;
    if (!node || !field) return;
    const rect = node.getBoundingClientRect();
    const origin = field.getBoundingClientRect();
    world.current.serial += 1;
    const id = world.current.serial;
    setBursts((list) => [
      ...list,
      { id, x: rect.left - origin.left + rect.width / 2, y: rect.top - origin.top + rect.height / 2 },
    ]);
    after(0.6, () => setBursts((list) => list.filter((burst) => burst.id !== id)));
  }

  /** `lane = null`: viên nang đã vượt vạch radar. */
  function settle(lane) {
    const w = world.current;
    if (paused || !turn || w.phase !== "falling" || turn.index !== w.index) return;
    const option = lane === null ? null : turn.options[lane];
    if (option === undefined) return;
    w.phase = "reveal";
    const correct = option !== null && sameAnswer(option, turn.card);
    stopSpeaking();
    if (correct) {
      session.hit(turn.card, 150);
      playSound("laser");
      playSound("explosion");
      explode(lane);
    } else {
      session.miss([turn.card], { shield: true, delay: 2.2 });
      if (option) playSound("wrong");
    }
    setTurn({ ...turn, phase: "reveal", chosen: lane, outcome: correct ? "correct" : option ? "wrong" : "timeout" });
    const next = turn.index + 1;
    after(correct ? 1.4 : 2.2, () => startTurn(next));
  }

  function skipSilentTurn() {
    if (!turn || paused) return;
    session.skip(turn.card);
    startTurn(turn.index + 1);
  }

  function frame(delta) {
    const w = world.current;
    if (!fieldRef.current || session.isOver()) return;
    if (w.index < 0) {
      startTurn(0);
      return;
    }
    if (w.phase !== "falling" || w.silent) return;
    w.y = Math.min(1, w.y + delta / Math.max(7, 12 - 1.5 * turns[w.index].wave));
    place();
    if (w.y >= 1) settle(null);
  }

  useEffect(() => {
    const onKeyDown = (event) => {
      // Đang tạm dừng thì để phím cho các nút của hộp tạm dừng
      if (paused || event.ctrlKey || event.metaKey || event.altKey) return;
      const lane = Number(event.key) - 1;
      if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) replay();
      } else if (!event.repeat && Number.isInteger(lane) && lane >= 0 && lane < 4) {
        settle(lane);
      }
    };
    // Chặn cả keyup: nếu không, Space còn "bấm" thêm nút đang được chọn
    const onKeyUp = (event) => {
      if (!paused && event.code === "Space") event.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  });

  // Tạm dừng thì ngắt tiếng; chơi tiếp thì đọc lại từ đang dở
  useEffect(() => {
    if (paused) {
      wasPaused.current = true;
      stopSpeaking();
    } else if (wasPaused.current) {
      wasPaused.current = false;
      if (turn && turn.phase !== "reveal") say(turn.card, () => beginFall(turn.index));
    }
    // Chỉ chạy khi bật/tắt tạm dừng
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  useEffect(() => () => stopSpeaking(), []);

  const revealed = turn?.phase === "reveal";
  const lanes = turn?.options.length || 4;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-col items-center gap-2 border-b border-[var(--arena-line)] bg-[#0b1a2c] px-3 py-3">
        <div className="relative my-1 h-16 w-16">
          {[0, 0.45, 0.9].map((delay) => (
            <span
              key={delay}
              className="gg-radar-ring"
              data-on={speaking}
              style={{ animationDelay: `${delay}s` }}
              aria-hidden="true"
            />
          ))}
          <button
            type="button"
            onClick={replay}
            disabled={revealed}
            aria-label="Nghe lại (phím Space)"
            title="Nghe lại (Space)"
            className="relative flex h-16 w-16 items-center justify-center border-2 border-[#38bdf8] bg-[#0e3350] text-[#e0f4ff] hover:bg-[#145078]"
          >
            <Volume2 className="h-7 w-7" />
          </button>
        </div>

        <div className="flex min-h-14 flex-col items-center justify-center text-center" aria-live="polite">
          {revealed ? (
            <>
              <p
                className="text-2xl font-bold break-all sm:text-3xl"
                style={{ color: turn.outcome === "correct" ? "#34f5a0" : "#ff8fa3" }}
                data-testid="sonar-term"
              >
                {turn.card.term}
              </p>
              <p className="line-clamp-1 text-sm text-white/65">
                {turn.outcome === "correct" ? "Chính xác! " : turn.outcome === "timeout" ? "Lọt radar! " : "Nhầm rồi! "}
                {turn.card.definition.replace(/\n/g, " · ")}
              </p>
            </>
          ) : silent ? (
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-[#ffd0d8]">
              <span>Không phát được âm thanh. Bấm loa để thử lại.</span>
              <button type="button" className="gg-hud-button" onClick={skipSilentTurn}>
                Bỏ qua từ này
              </button>
            </div>
          ) : (
            <p className="text-sm font-semibold text-[#7dd3fc]">
              {speaking ? "Đang phát sóng âm…" : "Chọn nghĩa của từ vừa nghe"}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="mr-1 text-xs text-white/50">Tốc độ đọc</span>
          {RATES.map((value) => (
            <button
              key={value}
              type="button"
              className="gg-hud-button !h-8"
              aria-pressed={rate === value}
              style={rate === value ? { background: "#38bdf8", color: "#05121f", borderColor: "#38bdf8" } : undefined}
              onClick={(event) => {
                event.currentTarget.blur();
                world.current.rate = value;
                setRate(value);
                replay();
              }}
            >
              {value.toFixed(1)}x
            </button>
          ))}
        </div>
      </div>

      <div
        ref={fieldRef}
        className="gg-grid relative grid min-h-0 flex-1 overflow-hidden"
        style={{ gridTemplateColumns: `repeat(${lanes}, minmax(0, 1fr))` }}
      >
        {turn?.options.map((option, lane) => {
          let state = "idle";
          if (revealed) {
            if (sameAnswer(option, turn.card)) state = "correct";
            else if (turn.chosen === lane) state = "wrong";
            else state = "faded";
          }
          return (
            <div key={`${turn.index}-${lane}`} className="relative min-w-0 border-r border-dashed border-[#38bdf8]/25 last:border-r-0">
              <button
                ref={(node) => {
                  capsules.current[lane] = node;
                  if (node) place();
                }}
                type="button"
                onClick={(event) => {
                  event.currentTarget.blur();
                  settle(lane);
                }}
                disabled={turn.phase !== "falling"}
                data-state={state}
                data-card={option.id}
                className="gg-capsule absolute inset-x-1 top-1 flex flex-col items-center gap-1 px-1.5 py-2 text-center sm:inset-x-3 sm:px-3"
              >
                <span className="flex h-6 w-6 items-center justify-center border border-[#38bdf8] text-xs font-bold text-[#7dd3fc]">
                  {lane + 1}
                </span>
                <CardImage card={option} className="h-14 max-w-full object-contain" />
                {option.definition ? (
                  <span className={`w-full text-xs font-semibold sm:text-base whitespace-pre-line break-words ${option.definition.includes("\n") ? "line-clamp-6" : "line-clamp-4"}`}>{option.definition}</span>
                ) : null}
              </button>
            </div>
          );
        })}
        {bursts.map((burst) => (
          <Burst key={burst.id} x={burst.x} y={burst.y} color="#38bdf8" />
        ))}
        <div
          className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#fbbf24]/70"
          style={{ bottom: RADAR_GAP }}
        >
          <span className="absolute right-2 text-[10px] font-bold tracking-widest text-[#fbbf24]/70 uppercase">Vạch radar</span>
        </div>
      </div>
    </div>
  );
}

export default SonarDefense;
