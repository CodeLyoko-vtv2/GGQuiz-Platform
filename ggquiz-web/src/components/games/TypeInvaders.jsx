import { useEffect, useRef, useState } from "react";
import { Zap } from "lucide-react";
import Burst from "./Burst";
import CardImage from "./CardImage";
import useGameLoop from "./useGameLoop";
import { answerForms, buildWaves, isAnswer, stripTags, typingProgress } from "../../utils/gameCards";
import { isMuted, playSound } from "../../utils/gameAudio";
import { speakText, stopSpeaking } from "../../utils/speech";

const INTRO_SECONDS = 1.4;
const EMP_SECONDS = 6;
const GROUND = 72; // khoảng cách từ đáy sân tới phòng tuyến
const VIETNAMESE_MARKS = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;
const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];

/** Gõ thuật ngữ để bắn hạ tàu mang định nghĩa (kỹ năng viết). */
function TypeInvaders({ cards, session, paused }) {
  const [waves] = useState(() => buildWaves(cards, { size: 6 }));
  const [ships, setShips] = useState([]);
  const [lock, setLock] = useState(null);
  const [text, setText] = useState("");
  const [wrong, setWrong] = useState(false);
  const [banner, setBanner] = useState("");
  const [emp, setEmp] = useState(false);
  const [shots, setShots] = useState([]);
  const [blasts, setBlasts] = useState([]);
  const [missed, setMissed] = useState(null);
  const [inputKey, setInputKey] = useState(0);
  const fieldRef = useRef(null);
  const turretRef = useRef(null);
  const inputRef = useRef(null);
  const composing = useRef(false);
  const world = useRef({ wave: -1, queue: [], ships: [], serial: 0, spawnIn: 0, intro: 0, emp: 0, lock: null, progress: 0, wrong: false });

  const after = useGameLoop(frame, !paused);

  useEffect(() => {
    if (!paused) inputRef.current?.focus();
  }, [paused, inputKey]);

  useEffect(() => () => stopSpeaking(), []);

  function place(ship) {
    const field = fieldRef.current;
    const el = ship.el;
    if (!field || !el) return;
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const left = Math.min(Math.max(ship.x * field.clientWidth - width / 2, 4), Math.max(4, field.clientWidth - width - 4));
    const top = 4 + ship.y * Math.max(24, field.clientHeight - height - GROUND - 4);
    el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    ship.cx = left + width / 2;
    ship.cy = top + height / 2;
  }

  function spawn(card) {
    const w = world.current;
    const lanes = Math.max(2, Math.min(5, Math.floor(fieldRef.current.clientWidth / 230)));
    // Chọn làn thoáng nhất: làn có tàu mới nhất đã xuống sâu nhất (hoặc đang trống)
    const room = Array.from({ length: lanes }, (_, lane) => {
      const x = (lane + 0.5) / lanes;
      const near = w.ships.filter((ship) => Math.abs(ship.x - x) < 0.5 / lanes + 0.01);
      return near.length ? Math.min(...near.map((ship) => ship.y)) : 2;
    });
    const best = Math.max(...room);
    const open = room.map((value, lane) => (value === best ? lane : -1)).filter((lane) => lane >= 0);
    const lane = pickRandom(open);
    const forms = answerForms(card.term);
    w.serial += 1;
    w.ships.push({
      key: w.serial,
      card,
      forms,
      letters: [...forms[0].replace(/ /g, "")].length,
      x: (lane + 0.5) / lanes,
      y: 0,
      el: null,
      cx: 0,
      cy: 0,
    });
    setShips([...w.ships]);
  }

  function remove(ship) {
    const w = world.current;
    w.ships = w.ships.filter((item) => item !== ship);
    setShips([...w.ships]);
  }

  function startWave(index) {
    const w = world.current;
    w.wave = index;
    w.queue = [...waves[index]];
    w.spawnIn = 0;
    w.intro = INTRO_SECONDS;
    setBanner(index === 0 ? "Đợt 1 — Sẵn sàng!" : `Đợt ${index + 1} — Tăng tốc!`);
    session.setWave(index + 1, waves.length);
  }

  function aim() {
    const w = world.current;
    const field = fieldRef.current;
    const turret = turretRef.current;
    if (!turret) return;
    const target = w.ships.find((ship) => ship.key === w.lock);
    const angle = target ? Math.atan2(target.cx - field.clientWidth / 2, field.clientHeight - 30 - target.cy) : 0;
    turret.style.transform = `rotate(${angle}rad)`;
  }

  function clearLock() {
    const w = world.current;
    w.lock = null;
    w.progress = 0;
    w.wrong = false;
    setLock(null);
    setWrong(false);
  }

  function resetInput() {
    clearLock();
    setText("");
    // Đang ghép chữ (Hangul, Kana, Pinyin) thì thay ô nhập để bộ gõ không chèn nốt chữ cũ
    if (composing.current) {
      composing.current = false;
      setInputKey((key) => key + 1);
    }
  }

  function fire(ship, plasma = false) {
    const field = fieldRef.current;
    world.current.serial += 1;
    const id = world.current.serial;
    setShots((list) => [
      ...list,
      { id, plasma, x1: field.clientWidth / 2, y1: field.clientHeight - 34, x2: ship.cx, y2: ship.cy },
    ]);
    after(plasma ? 0.28 : 0.14, () => setShots((list) => list.filter((shot) => shot.id !== id)));
    if (!plasma) playSound("laser");
  }

  function destroy(ship) {
    const w = world.current;
    fire(ship, true);
    w.serial += 1;
    const id = w.serial;
    setBlasts((list) => [...list, { id, x: ship.cx, y: ship.cy }]);
    after(0.6, () => setBlasts((list) => list.filter((blast) => blast.id !== id)));
    playSound("explosion");
    remove(ship);
    const combo = session.hit(ship.card, 100);
    if (combo % 5 === 0) {
      w.emp = EMP_SECONDS;
      setEmp(true);
      playSound("emp");
    }
    resetInput();
  }

  function reach(ship) {
    const w = world.current;
    remove(ship);
    w.serial += 1;
    const token = w.serial;
    setMissed({ card: ship.card, token });
    after(2.4, () => setMissed((current) => (current?.token === token ? null : current)));
    if (w.lock === ship.key) resetInput();
    session.miss([ship.card], { shield: true, delay: 2 });
    if (!isMuted()) speakText(stripTags(ship.card.term), { lang: ship.card.lang }).catch(() => {});
  }

  function frame(delta) {
    const w = world.current;
    if (!fieldRef.current || session.isOver()) return;
    if (w.wave < 0) {
      startWave(0);
      return;
    }
    if (w.emp > 0) {
      w.emp -= delta;
      if (w.emp <= 0) setEmp(false);
    }
    if (w.intro > 0) {
      w.intro -= delta;
      if (w.intro <= 0) setBanner("");
      return;
    }

    const slow = w.emp > 0 ? 0.4 : 1;
    w.spawnIn -= delta * slow;
    if (w.queue.length && (w.spawnIn <= 0 || !w.ships.length)) {
      spawn(w.queue.shift());
      w.spawnIn = Math.max(2.4, 4.2 - 0.6 * w.wave);
    }

    const step = (delta / Math.max(8, 17 - 2.5 * w.wave)) * slow;
    for (const ship of w.ships) {
      ship.y += step;
      place(ship);
    }
    w.ships.filter((ship) => ship.y >= 1).forEach(reach);
    if (session.isOver()) return;

    if (!w.queue.length && !w.ships.length) {
      if (w.wave + 1 < waves.length) startWave(w.wave + 1);
      else session.finish({ completed: true });
    }
    aim();
  }

  function evaluate(value, isComposing) {
    const w = world.current;
    if (paused || session.isOver() || !w.ships.length) return;
    if (!value.trim()) {
      clearLock();
      return;
    }
    const lowest = [...w.ships].sort((a, b) => b.y - a.y);
    const exact = lowest.find((ship) => isAnswer(value, ship.forms));
    if (exact) {
      destroy(exact);
      return;
    }
    const matches = lowest
      .map((ship) => ({ ship, progress: typingProgress(value, ship.forms) }))
      .filter((match) => match.progress !== null);
    if (matches.length) {
      const target = matches.find((match) => match.ship.key === w.lock) || matches[0];
      if (target.ship.key !== w.lock || target.progress > w.progress) fire(target.ship);
      w.lock = target.ship.key;
      w.progress = target.progress;
      w.wrong = false;
      setLock({ key: target.ship.key, progress: target.progress });
      setWrong(false);
      return;
    }
    // Chữ đang ghép dở thì chưa kết luận là gõ sai
    if (isComposing) return;
    if (!w.wrong) {
      session.slip(w.ships.find((ship) => ship.key === w.lock)?.card);
      playSound("wrong");
    }
    w.wrong = true;
    setWrong(true);
  }

  const imeHint = wrong && VIETNAMESE_MARKS.test(text) && ships.every((ship) => ship.card.lang !== "vi");

  return (
    <div className="flex h-full flex-col">
      <div
        ref={fieldRef}
        className="gg-grid relative min-h-0 flex-1 overflow-hidden"
        onPointerDown={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
      >
        {ships.map((ship) => {
          const locked = lock?.key === ship.key;
          const slots = Math.min(24, ship.letters);
          const lit = locked ? Math.max(1, Math.round(lock.progress * slots)) : 0;
          return (
            <div
              key={ship.key}
              ref={(node) => {
                ship.el = node;
                if (node) place(ship);
              }}
              data-ship={ship.card.id}
              data-locked={locked || undefined}
              className="gg-ship absolute top-0 left-0 w-40 sm:w-56"
            >
              <div className="gg-ship-body px-2.5 py-2 text-center">
                <CardImage card={ship.card} className="mx-auto mb-1 h-12 max-w-full object-contain" />
                {ship.card.definition ? (
                  <p className={`text-sm font-semibold whitespace-pre-line break-words ${ship.card.definition.includes("\n") ? "line-clamp-6" : "line-clamp-3"}`}>{ship.card.definition}</p>
                ) : null}
                <div className="mt-1.5 flex justify-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: slots }, (_, i) => (
                    <span
                      key={i}
                      className="h-1.5 max-w-3 flex-1"
                      style={{ background: i < lit ? "#fbbf24" : "rgb(255 255 255 / 0.2)" }}
                    />
                  ))}
                </div>
              </div>
              <div className="mx-auto h-2 w-10" style={{ background: locked ? "#fbbf24" : "#ff4d6d" }} />
            </div>
          );
        })}

        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {shots.map((shot) => (
            <line
              key={shot.id}
              x1={shot.x1}
              y1={shot.y1}
              x2={shot.x2}
              y2={shot.y2}
              stroke={shot.plasma ? "#c4b5fd" : "#fbbf24"}
              strokeWidth={shot.plasma ? 10 : 3}
              strokeDasharray={shot.plasma ? undefined : "26 12"}
              opacity={shot.plasma ? 0.85 : 1}
            />
          ))}
        </svg>
        {blasts.map((blast) => (
          <Burst key={blast.id} x={blast.x} y={blast.y} color="#fbbf24" />
        ))}

        <div
          className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#ff4d6d]/70"
          style={{ bottom: GROUND - 8 }}
        />
        <div className="pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 flex-col items-center">
          <div ref={turretRef} className="gg-turret" />
          <div className="gg-cannon-base" />
        </div>

        {banner ? (
          <p key={banner} className="gg-banner font-display absolute inset-x-3 top-1/3 text-center text-3xl font-bold">
            {banner}
          </p>
        ) : null}
        {emp ? (
          <>
            <div className="pointer-events-none absolute inset-0 border-2 border-[#38bdf8] bg-[#38bdf8]/10" />
            <p className="gg-banner absolute top-3 right-3 flex items-center gap-1.5 border border-[#38bdf8] bg-[#0b2a3d] px-3 py-1 text-xs font-bold text-[#7dd3fc] uppercase">
              <Zap className="h-3.5 w-3.5" /> Xung điện từ
            </p>
          </>
        ) : null}
        {missed ? (
          <div key={missed.token} className="gg-flash-red absolute inset-0" />
        ) : null}
        {missed ? (
          <p
            role="status"
            className="absolute inset-x-3 bottom-24 mx-auto max-w-md border border-[#ff4d6d] bg-[#2a0f1a] px-4 py-2 text-center text-sm"
          >
            Lọt phòng tuyến! Đáp án: <b className="text-lg text-[#ffd0d8]">{missed.card.term}</b>
            {missed.card.definition ? <span className="text-white/70"> — {missed.card.definition}</span> : null}
          </p>
        ) : null}
      </div>

      <div className="border-t border-[var(--arena-line)] bg-[#10122a] px-3 py-3">
        <input
          key={inputKey}
          ref={inputRef}
          autoFocus
          value={text}
          readOnly={paused}
          onChange={(event) => {
            const value = event.target.value;
            setText(value);
            evaluate(value, composing.current || event.nativeEvent.isComposing);
          }}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            if (!composing.current) return;
            composing.current = false;
            evaluate(event.target.value, false);
          }}
          onKeyDown={(event) => {
            // Enter khi đang gõ sai: xóa để gõ lại từ đầu
            if (event.key === "Enter" && !event.nativeEvent.isComposing && world.current.wrong) resetInput();
          }}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Gõ thuật ngữ"
          placeholder="Gõ thuật ngữ để bắn…"
          className="mx-auto block w-full max-w-md border-2 px-4 py-2.5 text-center text-lg font-semibold outline-none"
          style={{ background: "#181b38", color: "#fff", borderColor: wrong ? "#ff4d6d" : "#8e97fd" }}
        />
        <p className="mt-1.5 min-h-4 text-center text-xs text-white/55">
          {imeHint
            ? "Bộ gõ tiếng Việt đang đổi chữ — hãy tắt Unikey (Ctrl + Shift) khi gõ từ nước ngoài."
            : wrong
              ? "Sai chữ — xóa bớt hoặc nhấn Enter để gõ lại."
              : ""}
        </p>
      </div>
    </div>
  );
}

export default TypeInvaders;
