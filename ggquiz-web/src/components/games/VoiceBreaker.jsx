import { useEffect, useRef, useState } from "react";
import { Lightbulb, Mic, MicOff, SkipForward, Volume2 } from "lucide-react";
import VoiceWave from "../ai/VoiceWave";
import { findVoiceLanguage } from "../ai/voiceLanguages";
import Burst from "./Burst";
import CardImage from "./CardImage";
import useGameLoop from "./useGameLoop";
import useSpeechRecognizer from "./useSpeechRecognizer";
import { buildWaves, heardTerm, speakingHint, stripTags } from "../../utils/gameCards";
import { isMuted, playSound } from "../../utils/gameAudio";
import { speakText, stopSpeaking } from "../../utils/speech";

const ERRORS = {
  "audio-capture": "Không tìm thấy micro trên thiết bị.",
  network: "Nhận diện giọng nói cần kết nối mạng.",
  "language-not-supported": "Trình duyệt chưa nhận diện được ngôn ngữ này.",
};

/** Đọc to thuật ngữ để phá cổng khiên đang tiến tới (kỹ năng nói). */
function VoiceBreaker({ cards, session, paused }) {
  const [turns] = useState(() =>
    buildWaves(cards, { size: 6 }).flatMap((wave, number) => wave.map((card) => ({ card, wave: number })))
  );
  const waveCount = turns[turns.length - 1].wave + 1;
  const [turn, setTurn] = useState(null);
  const [mode, setMode] = useState("continuous");
  const [micOn, setMicOn] = useState(false);
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const [heard, setHeard] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [armed, setArmed] = useState(false);
  const [bursts, setBursts] = useState([]);
  const fieldRef = useRef(null);
  const coreRef = useRef(null);
  const gateRef = useRef(null);
  const world = useRef({ index: -1, x: 0, done: false, armed: false, listened: false, hinted: false, voice: 0, hold: 0, serial: 0 });

  const micWanted = mode === "continuous" ? micOn : holding;
  const { status, error, getLevel, retry } = useSpeechRecognizer({
    active: micWanted && !paused && !speaking && Boolean(turn) && !turn.outcome,
    meter: micWanted && !paused,
    lang: findVoiceLanguage(turn?.card.lang || "en").locale,
    resetKey: turn?.index,
    onResult: ({ heard: transcript, candidates }) => {
      const match = turn && candidates.find((candidate) => heardTerm(candidate, turn.card.term));
      // Máy có vài cách hiểu: đã trúng thì hiện đúng cách hiểu được tính
      setHeard(match ? match.trim() : transcript);
      if (match) settle("hit");
    },
  });
  const blocked = status === "denied" || status === "unsupported" || status === "error";
  const listening = status === "listening";

  const after = useGameLoop(frame, !paused);

  useEffect(() => {
    if (paused) stopSpeaking();
  }, [paused]);

  useEffect(() => () => stopSpeaking(), []);

  function place() {
    const field = fieldRef.current;
    const gate = gateRef.current;
    if (!field || !gate) return;
    const start = field.clientWidth - gate.offsetWidth - 8;
    const end = (coreRef.current?.offsetWidth || 0) + 12;
    const left = start - Math.max(0, start - end) * world.current.x;
    gate.style.transform = `translate3d(${left}px, -50%, 0)`;
  }

  function say(card) {
    const w = world.current;
    w.voice += 1;
    const voice = w.voice;
    setSpeaking(true);
    speakText(stripTags(card.term), { lang: card.lang })
      .catch((reason) => console.warn("Không phát được âm thanh:", reason))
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
    Object.assign(world.current, { index, x: 0, done: false, listened: false, hinted: false });
    setTurn({ index, card, outcome: null });
    setHint(false);
    setHeard("");
    session.setWave(wave + 1, waveCount);
  }

  function burstGate() {
    const field = fieldRef.current.getBoundingClientRect();
    const gate = gateRef.current?.getBoundingClientRect();
    if (!gate) return;
    world.current.serial += 1;
    const id = world.current.serial;
    setBursts((list) => [
      ...list,
      { id, x: gate.left - field.left + gate.width / 2, y: gate.top - field.top + gate.height / 2 },
    ]);
    after(0.7, () => setBursts((list) => list.filter((burst) => burst.id !== id)));
  }

  /** Kết thúc lượt: "hit" (đọc đúng), "miss" (khiên áp sát) hoặc "skip" (bỏ qua). */
  function settle(outcome) {
    const w = world.current;
    if (!turn || w.done || paused || turn.index !== w.index) return;
    w.done = true;
    setHolding(false);
    setTurn({ ...turn, outcome });
    if (outcome === "hit") {
      session.hit(turn.card, w.listened ? 60 : w.hinted ? 100 : 150);
      playSound("explosion");
      playSound("correct");
      burstGate();
    } else {
      if (outcome === "miss") session.miss([turn.card], { shield: true, delay: 2 });
      else session.skip(turn.card);
      if (!isMuted()) say(turn.card);
    }
    const next = turn.index + 1;
    after(outcome === "hit" ? 1.2 : 2.2, () => startTurn(next));
  }

  function frame(delta) {
    const w = world.current;
    if (!fieldRef.current || session.isOver()) return;
    if (w.index < 0) {
      startTurn(0);
      return;
    }
    // Cổng khiên chỉ bắt đầu tiến tới sau khi micro đã nghe được ít nhất một lần
    if (listening && !w.armed) {
      w.armed = true;
      setArmed(true);
    }
    // Đứng yên khi chưa bật micro, micro hỏng hoặc đang phát âm mẫu
    const micOff = mode === "continuous" && !micOn;
    if (!w.done && w.armed && !micOff && !blocked && !speaking) {
      w.x = Math.min(1, w.x + delta / Math.max(10, 16 - 2 * turns[w.index].wave));
      if (w.x >= 1) settle("miss");
    }
    place();
  }

  function press() {
    if (paused || mode !== "hold") return;
    world.current.hold += 1;
    setHolding(true);
  }

  // Thả nút vẫn nghe thêm một nhịp để bộ nhận diện trả kết quả cuối
  function release() {
    const { hold } = world.current;
    after(0.9, () => {
      if (world.current.hold === hold) setHolding(false);
    });
  }

  useEffect(() => {
    if (mode !== "hold") return undefined;
    const onKeyDown = (event) => {
      // Đang tạm dừng thì để phím cho các nút của hộp tạm dừng
      if (event.code !== "Space" || paused) return;
      event.preventDefault();
      if (!event.repeat) press();
    };
    // Vẫn nhận nhả phím khi tạm dừng, nếu không micro sẽ kẹt ở trạng thái đang giữ
    const onKeyUp = (event) => {
      if (event.code !== "Space") return;
      if (!paused) event.preventDefault();
      release();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  });

  function chooseMode(value) {
    setMode(value);
    setMicOn(false);
    setHolding(false);
  }

  const outcome = turn?.outcome;
  let micMessage = "Bật micro để cổng khiên bắt đầu tiến tới.";
  if (status === "unsupported") {
    micMessage = "Trình duyệt này chưa hỗ trợ nhận diện giọng nói. Hãy dùng Chrome, Edge hoặc Safari.";
  } else if (status === "denied") {
    micMessage = "Micro đang bị chặn. Hãy cho phép micro ở thanh địa chỉ rồi bấm Thử lại.";
  } else if (status === "error") {
    micMessage = ERRORS[error] || "Không nghe được giọng nói. Hãy bấm Thử lại.";
  } else if (outcome) {
    micMessage = { hit: "Khiên đã vỡ!", miss: "Cổng khiên đã áp sát!", skip: "Đã bỏ qua lượt này." }[outcome];
  } else if (speaking) {
    micMessage = "Đang phát âm mẫu…";
  } else if (listening) {
    micMessage = heard ? "" : "Đang nghe — hãy đọc to thuật ngữ.";
  } else if (mode === "continuous" && micOn) {
    micMessage = "Đang mở micro…";
  } else if (armed) {
    micMessage = mode === "hold" ? "Giữ nút (hoặc phím Space) rồi đọc." : "Micro đang tắt — cổng khiên tạm đứng yên.";
  } else if (mode === "hold") {
    micMessage = "Giữ nút (hoặc phím Space) rồi đọc — cổng khiên sẽ bắt đầu tiến tới.";
  }

  return (
    <div className="flex h-full flex-col">
      <div ref={fieldRef} className="gg-grid relative min-h-0 flex-1 overflow-hidden">
        <div ref={coreRef} className="absolute inset-y-0 left-0 flex w-16 items-center justify-center sm:w-28">
          <div
            className={`gg-core flex h-14 w-14 items-center justify-center sm:h-24 sm:w-24 ${listening ? "gg-core-live" : ""}`}
          >
            <Mic className="h-6 w-6 sm:h-10 sm:w-10" />
          </div>
        </div>

        {turn ? (
          <div
            key={turn.index}
            ref={(node) => {
              gateRef.current = node;
              if (node) place();
            }}
            className="absolute top-1/2 left-0 w-56 sm:w-80"
          >
            <div
              className={`gg-gate flex max-h-full flex-col items-center gap-2 px-3 py-4 text-center ${outcome === "hit" ? "gg-shatter" : ""}`}
              data-card={turn.card.id}
            >
              <CardImage card={turn.card} className="h-20 max-w-full object-contain sm:h-28" />
              {turn.card.definition ? (
                <p className={`text-lg font-bold sm:text-2xl whitespace-pre-line break-words ${turn.card.definition.includes("\n") ? "line-clamp-6" : "line-clamp-4"}`}>{turn.card.definition}</p>
              ) : null}
              {outcome ? (
                <p className="text-xl font-bold" style={{ color: outcome === "hit" ? "#34f5a0" : "#ff8fa3" }}>
                  {turn.card.term}
                </p>
              ) : hint ? (
                <>
                  <p className="text-sm font-semibold text-[#fbcfe8]">{speakingHint(turn.card.term)}</p>
                  <button
                    type="button"
                    className="gg-hud-button"
                    onClick={(event) => {
                      event.currentTarget.blur();
                      world.current.listened = true;
                      say(turn.card);
                    }}
                  >
                    <Volume2 className="h-4 w-4" /> Nghe mẫu
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="gg-hud-button"
                  onClick={(event) => {
                    event.currentTarget.blur();
                    world.current.hinted = true;
                    setHint(true);
                  }}
                >
                  <Lightbulb className="h-4 w-4" /> Gợi ý
                </button>
              )}
            </div>
          </div>
        ) : null}

        {outcome === "hit" ? (
          <div className="gg-shockwave absolute top-1/2 right-0 left-10 h-3 origin-left -translate-y-1/2 bg-[#f9a8d4]" />
        ) : null}
        {bursts.map((burst) => (
          <Burst key={burst.id} x={burst.x} y={burst.y} color="#f472b6" count={20} spread={110} />
        ))}
        {outcome === "miss" ? <div className="gg-flash-red absolute inset-0" /> : null}
      </div>

      <div className="flex flex-col items-center gap-2 border-t border-[var(--arena-line)] bg-[#10122a] px-3 py-3">
        <div className="flex min-h-12 w-full max-w-xl flex-col items-center justify-center text-center" aria-live="polite">
          {listening ? (
            <div className="flex w-full max-w-56">
              <VoiceWave getLevel={getLevel} />
            </div>
          ) : null}
          {heard ? (
            <p className="text-sm">
              Máy nghe được: <b className="text-base text-[#fbcfe8]">“{heard}”</b>
            </p>
          ) : null}
          {micMessage ? (
            <p className={`text-xs ${blocked ? "text-[#ffd0d8]" : "text-white/60"}`}>{micMessage}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="flex" role="group" aria-label="Chế độ micro">
            {[
              ["continuous", "Nghe liên tục"],
              ["hold", "Nhấn để nói"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                className="gg-hud-button"
                style={mode === value ? { background: "#f472b6", color: "#1f0716", borderColor: "#f472b6" } : undefined}
                onClick={(event) => {
                  event.currentTarget.blur();
                  chooseMode(value);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {blocked && status !== "unsupported" ? (
            <button type="button" className="gg-arena-button" onClick={retry}>
              Thử lại
            </button>
          ) : null}
          {!blocked && mode === "continuous" ? (
            <button
              type="button"
              className="gg-arena-button"
              data-primary={!micOn || undefined}
              onClick={(event) => {
                event.currentTarget.blur();
                setMicOn((value) => !value);
              }}
            >
              {micOn ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {micOn ? "Tắt micro" : "Bật micro"}
            </button>
          ) : null}
          {!blocked && mode === "hold" ? (
            <button
              type="button"
              className="gg-arena-button touch-none"
              data-primary
              onPointerDown={(event) => {
                event.preventDefault();
                event.currentTarget.setPointerCapture?.(event.pointerId);
                press();
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onContextMenu={(event) => event.preventDefault()}
            >
              <Mic className="h-4 w-4" /> {holding ? "Đang nghe…" : "Giữ để nói"}
            </button>
          ) : null}

          <button
            type="button"
            className="gg-arena-button"
            disabled={!turn || Boolean(outcome)}
            onClick={(event) => {
              event.currentTarget.blur();
              settle("skip");
            }}
          >
            <SkipForward className="h-4 w-4" /> Bỏ qua lượt này (Đang ở nơi ồn ào)
          </button>
        </div>
      </div>
    </div>
  );
}

export default VoiceBreaker;
