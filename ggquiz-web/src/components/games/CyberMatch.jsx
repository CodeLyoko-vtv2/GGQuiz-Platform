import { useEffect, useRef, useState } from "react";
import Burst from "./Burst";
import CardImage from "./CardImage";
import useGameLoop from "./useGameLoop";
import { buildWaves, sameAnswer, shuffle, stripTags } from "../../utils/gameCards";
import { formatTime } from "../../utils/gameRecords";
import { isMuted, playSound } from "../../utils/gameAudio";
import { speakText, stopSpeaking } from "../../utils/speech";

const SECONDS_PER_PAIR = 6;
const GRACE_SECONDS = 12;

const dealBoard = (cards, board) =>
  shuffle(
    cards.flatMap((card) => [
      { key: `${board}-t-${card.id}`, kind: "term", card },
      { key: `${board}-d-${card.id}`, kind: "def", card },
    ])
  );

/** Ghép thuật ngữ với định nghĩa, đua thời gian (kỹ năng đọc). */
function CyberMatch({ cards, session, paused, clockRef }) {
  const [boards] = useState(() => {
    const pairs = window.innerWidth >= 1024 ? 8 : 6;
    return buildWaves(cards, { size: pairs, max: pairs });
  });
  const [limit] = useState(
    () => boards.reduce((sum, board) => sum + board.length, 0) * SECONDS_PER_PAIR + GRACE_SECONDS
  );
  const [narrow] = useState(() => window.innerWidth < 640);
  const [index, setIndex] = useState(0);
  const [tiles, setTiles] = useState(() => dealBoard(boards[0], 0));
  const [states, setStates] = useState({});
  const [selected, setSelected] = useState(null);
  const [bursts, setBursts] = useState([]);
  const areaRef = useRef(null);
  const barRef = useRef(null);
  const leftRef = useRef(null);
  const tileRefs = useRef(new Map());
  const world = useRef({ cleared: new Set(), serial: 0 });

  const after = useGameLoop(frame, !paused);

  useEffect(() => {
    session.setWave(index + 1, boards.length);
  }, [session, index, boards.length]);

  useEffect(() => () => stopSpeaking(), []);

  function frame() {
    if (session.isOver()) return;
    const seconds = session.elapsed() / 1000;
    const left = Math.max(0, limit - seconds);
    if (clockRef.current) clockRef.current.textContent = formatTime(seconds * 1000);
    if (barRef.current) barRef.current.style.transform = `scaleX(${left / limit})`;
    if (leftRef.current) leftRef.current.textContent = `Còn ${Math.ceil(left)} giây`;
    if (left > 0) return;
    // Hết giờ: các cặp chưa ghép được đưa vào danh sách ôn
    tiles
      .filter((tile) => tile.kind === "term" && !world.current.cleared.has(tile.key))
      .forEach((tile) => session.skip(tile.card));
    session.finish({ completed: false, reason: "time" });
  }

  function burstAt(keys) {
    const origin = areaRef.current.getBoundingClientRect();
    const added = [];
    for (const key of keys) {
      const rect = tileRefs.current.get(key)?.getBoundingClientRect();
      if (!rect) continue;
      world.current.serial += 1;
      added.push({
        id: world.current.serial,
        x: rect.left - origin.left + rect.width / 2,
        y: rect.top - origin.top + rect.height / 2,
      });
    }
    setBursts((list) => [...list, ...added]);
    after(0.6, () => setBursts((list) => list.filter((burst) => !added.includes(burst))));
  }

  function nextBoard() {
    const next = index + 1;
    world.current.cleared = new Set();
    setIndex(next);
    setTiles(dealBoard(boards[next], next));
    setStates({});
    setSelected(null);
  }

  function correct(term, def) {
    const { cleared } = world.current;
    setStates((current) => ({ ...current, [term.key]: "correct", [def.key]: "correct" }));
    cleared.add(term.key);
    cleared.add(def.key);
    playSound("correct");
    burstAt([term.key, def.key]);
    session.hit(term.card, 100);
    if (!isMuted()) speakText(stripTags(term.card.term), { lang: term.card.lang }).catch(() => {});
    after(0.45, () => setStates((current) => ({ ...current, [term.key]: "gone", [def.key]: "gone" })));

    const rest = tiles.filter((tile) => !cleared.has(tile.key));
    const movable = rest.some(
      (a) => a.kind === "term" && rest.some((b) => b.kind === "def" && sameAnswer(a.card, b.card))
    );
    if (movable) return;
    if (index + 1 >= boards.length) {
      const timeMs = session.elapsed();
      if (clockRef.current) clockRef.current.textContent = formatTime(timeMs);
      session.finish({ completed: true, timeMs });
    } else {
      after(0.7, nextBoard);
    }
  }

  function mismatch(term, def) {
    setStates((current) => ({ ...current, [term.key]: "wrong", [def.key]: "wrong" }));
    playSound("wrong");
    session.miss([term.card, def.card]);
    after(0.4, () =>
      setStates((current) => {
        const next = { ...current };
        if (next[term.key] === "wrong") delete next[term.key];
        if (next[def.key] === "wrong") delete next[def.key];
        return next;
      })
    );
  }

  function pick(tile) {
    if (paused || session.isOver() || states[tile.key]) return;
    if (selected === tile.key) {
      setSelected(null);
      return;
    }
    const first = tiles.find((item) => item.key === selected);
    if (!first || first.kind === tile.kind) {
      setSelected(tile.key);
      return;
    }
    setSelected(null);
    const term = tile.kind === "term" ? tile : first;
    const def = tile.kind === "term" ? first : tile;
    if (sameAnswer(term.card, def.card)) correct(term, def);
    else mismatch(term, def);
  }

  const count = tiles.length;
  const columns = count <= 4 ? 2 : narrow || count <= 6 ? 3 : count <= 16 ? 4 : 5;
  const rows = Math.ceil(count / columns);

  return (
    <div className="gg-grid flex h-full flex-col">
      <div className="px-3 pt-3 sm:px-5">
        <div className="mx-auto max-w-5xl">
          <div className="h-1.5 bg-white/10">
            <div ref={barRef} className="h-full origin-left bg-[#34f5a0]" />
          </div>
          <div className="mt-1 flex justify-between text-xs text-white/55">
            <span>Chọn 1 thuật ngữ và 1 định nghĩa khớp nhau</span>
            <span ref={leftRef} />
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
        <div ref={areaRef} className="relative mx-auto flex min-h-full max-w-5xl items-center">
          <div
            className="grid w-full gap-2 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridAutoRows: `clamp(76px, ${Math.floor(66 / rows)}vh, 170px)`,
            }}
          >
            {tiles.map((tile) => {
              const state = states[tile.key] || (selected === tile.key ? "selected" : "idle");
              return (
                <button
                  key={tile.key}
                  ref={(node) => {
                    if (node) tileRefs.current.set(tile.key, node);
                    else tileRefs.current.delete(tile.key);
                  }}
                  type="button"
                  onClick={() => pick(tile)}
                  data-state={state}
                  data-kind={tile.kind}
                  data-card={tile.card.id}
                  className="gg-tile flex min-h-0 flex-col items-center justify-center gap-1 overflow-hidden p-1.5 text-center sm:p-2.5"
                >
                  {tile.kind === "term" ? (
                    <span className="line-clamp-4 w-full text-base font-bold break-words sm:text-xl">{tile.card.term}</span>
                  ) : (
                    <>
                      <CardImage card={tile.card} className="min-h-0 max-w-full flex-1 object-contain" />
                      {tile.card.definition ? (
                        <span className={`w-full text-xs whitespace-pre-line break-words text-white/85 sm:text-sm ${tile.card.definition.includes("\n") ? "line-clamp-6" : "line-clamp-3"}`}>
                          {tile.card.definition}
                        </span>
                      ) : null}
                    </>
                  )}
                </button>
              );
            })}
          </div>
          {bursts.map((burst) => (
            <Burst key={burst.id} x={burst.x} y={burst.y} color="#34f5a0" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default CyberMatch;
