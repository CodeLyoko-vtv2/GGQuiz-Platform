import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play, Trophy } from "lucide-react";
import GameArena from "./GameArena";
import GameCover from "./GameCover";
import { findGame, GAMES } from "./gameCatalog";
import { unlockAudio } from "../../utils/gameAudio";
import { formatScore, formatTime, loadRecords } from "../../utils/gameRecords";
import "./games.css";

/** Khu "Trò chơi luyện 4 kỹ năng": băng chuyền thẻ trò chơi và đấu trường của học phần. */
function GameSection({ setId, title, cards, sourceLanguage, targetLanguages, isOwner, onOpenChange }) {
  const [activeId, setActiveId] = useState(null);
  const [records, setRecords] = useState(() => loadRecords(setId));
  const [edges, setEdges] = useState({ start: true, end: false });
  const trackRef = useRef(null);
  const active = findGame(activeId);

  function updateEdges() {
    const track = trackRef.current;
    if (!track) return;
    const start = track.scrollLeft <= 4;
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }));
  }

  useEffect(() => {
    const observer = new ResizeObserver(updateEdges);
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, []);

  // Rời học phần khi đang chơi (nút Back của trình duyệt) thì báo trang là đã đóng trò chơi
  useEffect(() => () => onOpenChange?.(false), [onOpenChange]);

  function slide(direction) {
    const track = trackRef.current;
    const step = (track.firstElementChild?.offsetWidth || track.clientWidth) + 16;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  function open(id) {
    unlockAudio();
    setActiveId(id);
    onOpenChange?.(true);
  }

  const close = useCallback(() => {
    setActiveId(null);
    setRecords(loadRecords(setId));
    onOpenChange?.(false);
  }, [setId, onOpenChange]);

  return (
    <section className="mb-12" aria-labelledby="gg-games-title">
      <h2 id="gg-games-title" className="text-xl font-bold text-gray-900">
        Nắm vững nội dung học qua các trò chơi
      </h2>
      <p className="mt-1 mb-2 text-sm text-gg-muted">
        Luyện toàn diện 4 kỹ năng Nghe, Nói, Đọc, Viết từ chính bộ thẻ của bạn
      </p>

      <div className="flex items-center gap-1.5 sm:gap-3">
        <button
          type="button"
          className="gg-game-arrow"
          onClick={() => slide(-1)}
          disabled={edges.start}
          aria-label="Trò chơi trước"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="gg-game-carousel min-w-0 flex-1">
          <div ref={trackRef} className="gg-game-track" onScroll={updateEdges}>
            {GAMES.map((game) => {
              const record = records[game.id];
              return (
                <button
                  key={game.id}
                  type="button"
                  className="gg-game-card group"
                  style={{ "--game": game.color }}
                  data-game={game.id}
                  onClick={() => open(game.id)}
                >
                  <span className="block aspect-video w-full overflow-hidden">
                    <GameCover gameId={game.id} className="h-full w-full transition duration-300 group-hover:scale-105" />
                  </span>
                  <span className="flex flex-1 flex-col gap-1.5 border-t-2 p-3.5" style={{ borderColor: game.color }}>
                    <span
                      className="self-start px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#121216] uppercase"
                      style={{ background: game.color }}
                    >
                      {game.skill}
                    </span>
                    <span className="font-display text-xl leading-tight font-bold">{game.name}</span>
                    <span className="-mt-1 text-xs font-semibold text-gg-muted">{game.subtitle}</span>
                    <span className="text-sm text-gg-muted">{game.tagline}</span>
                    <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1.5">
                      {record ? (
                        <span className="inline-flex items-center gap-1 border border-[#f59e0b] px-1.5 py-0.5 text-xs font-bold">
                          <Trophy className="h-3.5 w-3.5 text-[#f59e0b]" />
                          Kỷ lục {formatScore(record.score)}
                          {game.shields === null && record.timeMs ? ` · ${formatTime(record.timeMs)}` : ""}
                        </span>
                      ) : null}
                      <span className="ml-auto inline-flex items-center gap-1 text-xs font-bold uppercase">
                        <Play className="h-3.5 w-3.5" /> Chơi ngay
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          className="gg-game-arrow"
          onClick={() => slide(1)}
          disabled={edges.end}
          aria-label="Trò chơi tiếp theo"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {active ? (
        <GameArena
          key={active.id}
          game={active}
          setId={setId}
          title={title}
          cards={cards}
          sourceLanguage={sourceLanguage}
          targetLanguages={targetLanguages}
          isOwner={isOwner}
          onExit={close}
          onSwitch={open}
        />
      ) : null}
    </section>
  );
}

export default GameSection;
