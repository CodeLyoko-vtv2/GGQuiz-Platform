import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../api/client";
import { getPlayerWindow, getTopPlayers } from "../api/discoveryApi";

const PAGE = 50;

/** Gộp một đoạn bảng vào những dòng đã có; thứ hạng đổi giữa hai lần tải thì một người không hiện hai chỗ. */
function mergeRows(rows, players) {
  const incoming = new Set(players.map((player) => player.id));
  const next = new Map([...rows].filter(([, player]) => !incoming.has(player.id)));
  for (const player of players) next.set(player.position, player);
  return next;
}

/**
 * Bảng xếp hạng tải từng đoạn: `rows` là Map<thứ hạng, người chơi>, `total` là tổng số người chơi.
 * `ensure(position)` tải đoạn chứa thứ hạng đó, `add(players, total)` gộp kết quả tìm kiếm.
 * `period`: "all" | "week"; đổi giai đoạn thì tải lại từ đầu.
 */
export default function useRanking(period = "all") {
  const [state, setState] = useState({ rows: null, total: 0, me: null, error: "", period });
  const pendingRef = useRef(new Set());

  useEffect(() => {
    let cancelled = false;
    pendingRef.current = new Set();
    getTopPlayers(period)
      .then(({ players, me, total }) => {
        if (cancelled) return;
        setState({ rows: mergeRows(new Map(), players), total: total ?? players.length, me, error: "", period });
      })
      .catch((err) => {
        if (!cancelled) setState({ rows: null, total: 0, me: null, error: getApiErrorMessage(err), period });
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const add = useCallback((players, total) => {
    setState((current) => ({
      ...current,
      rows: mergeRows(current.rows || new Map(), players),
      total: total ?? current.total,
    }));
  }, []);

  const ensure = useCallback(
    (position) => {
      const from = Math.floor((position - 1) / PAGE) * PAGE + 1;
      if (pendingRef.current.has(from)) return;
      pendingRef.current.add(from);
      const pending = pendingRef.current;
      getPlayerWindow(from, PAGE, period)
        // Đã đổi giai đoạn trong lúc chờ thì bỏ kết quả cũ
        .then(({ players, total }) => pending === pendingRef.current && add(players, total))
        .catch((err) => toast.error(getApiErrorMessage(err), { id: "ranking-window" }))
        .finally(() => pending.delete(from));
    },
    [add, period]
  );

  // Đang chờ bảng của giai đoạn mới thì không hiện bảng cũ
  const current = state.period === period ? state : { rows: null, total: 0, me: null, error: "" };
  return { ...current, add, ensure };
}
