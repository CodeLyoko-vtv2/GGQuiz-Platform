import { useEffect, useRef, useState } from "react";
import { RotateCcw, Shuffle, Trophy, Undo2, Volume2 } from "lucide-react";
import CardImage from "./CardImage";
import { GAMES } from "./gameCatalog";
import { stripTags } from "../../utils/gameCards";
import { formatScore, formatTime } from "../../utils/gameRecords";
import { speakText } from "../../utils/speech";

const TITLES = { done: "Hoàn thành!", shields: "Hết lá chắn", time: "Hết giờ" };

function Stat({ label, value, note }) {
  return (
    <div className="gg-panel-dark px-3 py-3 text-center">
      <p className="text-[11px] font-bold tracking-wider text-white/50 uppercase">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold">{value}</p>
      {note ? <p className="text-[11px] text-white/50">{note}</p> : null}
    </div>
  );
}

/** Bảng tổng kết sau trận: chỉ số, kỷ lục, từ cần ôn và các lối đi tiếp. */
function GameResults({ game, result, onReplay, onSwitch, onExit }) {
  const [switching, setSwitching] = useState(false);
  const replayRef = useRef(null);
  const { record } = result;
  const isRecord = record.newScore || record.newTime;

  useEffect(() => {
    replayRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="gg-grid h-full overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 sm:p-6">
        <div className="gg-banner text-center">
          <h3
            className="font-display text-3xl font-bold uppercase sm:text-4xl"
            style={{ color: result.completed ? "#34f5a0" : "#ff8fa3" }}
          >
            {TITLES[result.reason]}
          </h3>
          {isRecord ? (
            <p className="mt-2 inline-flex items-center gap-2 border border-[#fbbf24] bg-[#2b2012] px-3 py-1 text-sm font-bold text-[#fde68a]">
              <Trophy className="h-4 w-4" />
              {record.newScore ? "Kỷ lục điểm mới!" : "Kỷ lục tốc độ mới!"}
              <span className="font-normal text-white/60">
                {record.newScore
                  ? `Cũ: ${formatScore(record.previous.score)}`
                  : `Cũ: ${formatTime(record.previous.timeMs)}`}
              </span>
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Điểm số" value={formatScore(result.score)} />
          <Stat label="Độ chính xác" value={result.accuracy === null ? "—" : `${result.accuracy}%`} />
          <Stat label="Combo cao nhất" value={result.maxCombo} />
          <Stat
            label="Thời gian"
            value={formatTime(result.timeMs)}
            note={result.completed ? "hoàn thành" : "chưa hoàn thành"}
          />
        </div>

        <section className="gg-panel-dark p-3 sm:p-4">
          <h4 className="font-display text-lg font-bold">Từ vựng cần ôn luyện thêm</h4>
          {result.review.length === 0 ? (
            <p className="mt-2 text-sm text-white/60">Tuyệt vời! Bạn không bỏ lỡ từ nào trong trận này.</p>
          ) : (
            <ul className="mt-2 divide-y divide-white/10">
              {result.review.map((card) => (
                <li key={card.id} className="flex items-center gap-3 py-2">
                  <button
                    type="button"
                    className="gg-hud-button shrink-0"
                    aria-label={`Nghe phát âm ${card.term}`}
                    title="Nghe phát âm"
                    onClick={() => speakText(stripTags(card.term), { lang: card.lang }).catch(() => {})}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold break-words">{card.term}</p>
                    <p className="text-sm break-words whitespace-pre-line text-white/60">{card.definition}</p>
                  </div>
                  <CardImage card={card} className="h-10 w-10 shrink-0 object-contain" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap justify-center gap-2">
          <button ref={replayRef} type="button" className="gg-arena-button" data-primary onClick={onReplay}>
            <RotateCcw className="h-4 w-4" /> Chơi lại trò này
          </button>
          <button type="button" className="gg-arena-button" aria-expanded={switching} onClick={() => setSwitching((v) => !v)}>
            <Shuffle className="h-4 w-4" /> Chuyển sang kỹ năng khác
          </button>
          <button type="button" className="gg-arena-button" onClick={onExit}>
            <Undo2 className="h-4 w-4" /> Quay về học phần
          </button>
        </div>

        {switching ? (
          <div className="grid gap-2 sm:grid-cols-3">
            {GAMES.filter((item) => item.id !== game.id).map((item) => (
              <button
                key={item.id}
                type="button"
                className="gg-tile flex items-center gap-2 p-3 text-left"
                onClick={() => onSwitch(item.id)}
              >
                <item.icon className="h-5 w-5 shrink-0" style={{ color: item.color }} />
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase" style={{ color: item.color }}>
                    {item.skill}
                  </span>
                  <span className="font-display block font-bold">{item.name}</span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default GameResults;
