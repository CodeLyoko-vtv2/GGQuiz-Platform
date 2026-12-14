// Danh sách từ hạng 4: chỉ dựng những dòng đang nhìn thấy nên bảng 100.000 người vẫn nhẹ.
// Đổi `target` thì lướt nhanh tới đó và dừng khi người ấy nằm giữa khung.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PODIUM_SIZE } from "../../domain/leaderboard";
import { t } from "../../i18n";
import PlayerRow from "./PlayerRow";

/** Chiều cao một dòng (px), khớp .gg-ranklist trong styles/leaderboard.css. */
const ROW_HEIGHT = 84;
const VISIBLE_ROWS = 5;
const OVERSCAN = 3;
const FLY_MS = 500;
const FIRST_POSITION = PODIUM_SIZE + 1;

const easeOut = (progress) => 1 - (1 - progress) ** 3;

function VirtualRanking({ rows, total, myId, found, target, onArrive, onNeed, ref }) {
  const count = Math.max(0, total - PODIUM_SIZE);
  const height = Math.min(VISIBLE_ROWS, count) * ROW_HEIGHT;
  const scrollRef = useRef(null);
  const [first, setFirst] = useState(0);
  const [flying, setFlying] = useState(false);

  const latest = useRef({});
  useLayoutEffect(() => {
    latest.current = { rows, count, height, onArrive, onNeed };
  });

  // Cuộn tay tới đâu thì tải tới đó; lúc đang lướt thì không tải những đoạn chỉ bay qua
  useEffect(() => {
    if (flying) return undefined;
    const timer = setTimeout(() => {
      const { rows: loaded, count: size, onNeed: need } = latest.current;
      const end = Math.min(size, first + VISIBLE_ROWS + OVERSCAN);
      for (let index = Math.max(0, first - OVERSCAN); index < end; index += 1) {
        if (!loaded.has(index + FIRST_POSITION)) need(index + FIRST_POSITION);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [first, flying, count]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!target || !node) return undefined;
    const { count: size, height: view } = latest.current;
    const centered = (target.position - FIRST_POSITION) * ROW_HEIGHT - (view - ROW_HEIGHT) / 2;
    // Hạng đầu và cuối danh sách không đủ dòng ở một phía nên dừng ở mép
    const goal = Math.max(0, Math.min(centered, size * ROW_HEIGHT - view));
    const from = node.scrollTop;
    let frame = 0;
    let fallback = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
    };
    const arrive = () => {
      stop();
      node.scrollTop = goal;
      setFirst(Math.floor(goal / ROW_HEIGHT));
      setFlying(false);
      latest.current.onArrive(target);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(goal - from) < 1) {
      arrive();
      return undefined;
    }
    setFlying(true);
    let start = null;
    const step = (now) => {
      start ??= now;
      const progress = Math.min(1, (now - start) / FLY_MS);
      node.scrollTop = from + (goal - from) * easeOut(progress);
      if (progress < 1) frame = requestAnimationFrame(step);
      else arrive();
    };
    frame = requestAnimationFrame(step);
    // Tab nền không chạy khung hình: vẫn phải tới đích
    fallback = setTimeout(arrive, FLY_MS + 200);
    return () => {
      stop();
      setFlying(false);
    };
  }, [target]);

  const indexes = [];
  for (let index = Math.max(0, first - OVERSCAN); index < Math.min(count, first + VISIBLE_ROWS + OVERSCAN); index += 1) {
    indexes.push(index);
  }

  return (
    <div
      ref={(node) => {
        scrollRef.current = node;
        if (ref) ref.current = node;
      }}
      className="gg-ranklist"
      style={{ height }}
      data-flying={flying || undefined}
      tabIndex={0}
      role="region"
      aria-label={t("Từ hạng 4")}
      onScroll={(event) => setFirst(Math.floor(event.currentTarget.scrollTop / ROW_HEIGHT))}
    >
      <ol style={{ height: count * ROW_HEIGHT }}>
        {indexes.map((index) => {
          const position = index + FIRST_POSITION;
          const player = rows.get(position);
          return (
            <li key={position} value={position} style={{ top: index * ROW_HEIGHT }}>
              {player ? (
                <PlayerRow player={player} mine={player.id === myId} found={found?.id === player.id} />
              ) : (
                <div className="gg-banner gg-banner--ghost">
                  <span className="gg-banner__place">{position}</span>
                  <span className="gg-banner__bones" aria-hidden="true" />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default VirtualRanking;
