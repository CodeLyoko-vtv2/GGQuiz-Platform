// Danh sách từ hạng 4, xếp thẳng hàng dọc dưới bục vinh quang. Chỉ dựng những dòng đang nhìn thấy nên bảng
// 100.000 người vẫn nhẹ. Đổi `target` thì lướt nhanh tới người đó, đặt vào giữa khung (sát đầu hoặc cuối
// bảng thì dừng ở mép).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PODIUM_SIZE } from "../../domain/leaderboard";
import useElementSize from "../../hooks/useElementSize";
import { t } from "../../i18n";
import PlayerRow from "./PlayerRow";

/** Chiều cao một dòng (px), khớp --row trong .gg-ranklist (styles/leaderboard.css). */
export const ROW_HEIGHT = 96;
/** Số dòng thấy được cùng lúc trong khung. */
const VISIBLE_ROWS = 6;
const OVERSCAN = 3;
const FLY_MS = 500;
// Dải mờ dần ở hai đầu danh sách (px)
const FADE = 48;
const FIRST_POSITION = PODIUM_SIZE + 1;

const easeOut = (progress) => 1 - (1 - progress) ** 3;

/** Độ mờ hai đầu theo phần còn cuộn được. */
function paint(node) {
  const { scrollTop, clientHeight, scrollHeight } = node;
  if (!clientHeight) return;
  node.style.setProperty("--fade-top", `${Math.min(FADE, scrollTop)}px`);
  node.style.setProperty("--fade-bottom", `${Math.min(FADE, Math.max(0, scrollHeight - clientHeight - scrollTop))}px`);
}

function VirtualRanking({ rows, total, myId, found, target, onArrive, onNeed, metric = "xp", ref }) {
  const count = Math.max(0, total - PODIUM_SIZE);
  // `node` chỉ để biết khi nào khung đã dựng; thao tác cuộn đi qua scrollRef
  const [node, setNode, { height: view }] = useElementSize();
  const scrollRef = useRef(null);
  const [first, setFirst] = useState(0);
  const [flying, setFlying] = useState(false);
  const length = count * ROW_HEIGHT;
  const visible = Math.ceil((view || VISIBLE_ROWS * ROW_HEIGHT) / ROW_HEIGHT) + 1;

  const latest = useRef({});
  useLayoutEffect(() => {
    latest.current = { rows, count, view, length, visible, onArrive, onNeed };
  });

  useLayoutEffect(() => {
    if (scrollRef.current) paint(scrollRef.current);
  });

  // Cuộn tay tới đâu thì tải tới đó; lúc đang lướt thì không tải những đoạn chỉ bay qua
  useEffect(() => {
    if (flying) return undefined;
    const timer = setTimeout(() => {
      const { rows: loaded, count: size, visible: shown, onNeed: need } = latest.current;
      const end = Math.min(size, first + shown + OVERSCAN);
      for (let row = Math.max(0, first - OVERSCAN); row < end; row += 1) {
        if (!loaded.has(row + FIRST_POSITION)) need(row + FIRST_POSITION);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [first, flying, count, rows]);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!target || !node || !scroller) return undefined;
    const { view: height, length: full } = latest.current;
    const centered = (target.position - FIRST_POSITION) * ROW_HEIGHT - (height - ROW_HEIGHT) / 2;
    const goal = Math.max(0, Math.min(centered, full - height));
    const from = scroller.scrollTop;
    let frame = 0;
    let fallback = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
    };
    const arrive = () => {
      stop();
      scroller.scrollTop = goal;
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
      scroller.scrollTop = from + (goal - from) * easeOut(progress);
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
  }, [target, node]);

  const attach = useCallback(
    (element) => {
      scrollRef.current = element;
      setNode(element);
      if (ref) ref.current = element;
    },
    [ref, setNode]
  );

  const scrolled = (event) => {
    paint(event.currentTarget);
    setFirst(Math.floor(event.currentTarget.scrollTop / ROW_HEIGHT));
  };

  const indexes = [];
  for (let row = Math.max(0, first - OVERSCAN); row < Math.min(count, first + visible + OVERSCAN); row += 1) {
    indexes.push(row);
  }

  return (
    <div
      ref={attach}
      className="gg-ranklist"
      style={{ "--rows": Math.min(VISIBLE_ROWS, count) }}
      data-flying={flying || undefined}
      tabIndex={0}
      role="region"
      aria-label={t("Từ hạng 4")}
      onScroll={scrolled}
    >
      <ol style={{ height: length }}>
        {indexes.map((row) => {
          const position = row + FIRST_POSITION;
          const player = rows.get(position);
          return (
            <li key={position} value={position} style={{ top: row * ROW_HEIGHT }}>
              {player ? (
                <PlayerRow player={player} mine={player.id === myId} found={found?.id === player.id} metric={metric} />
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
