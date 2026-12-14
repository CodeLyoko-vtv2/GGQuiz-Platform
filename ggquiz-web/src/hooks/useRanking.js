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
 */
export default function useRanking() {
  const [state, setState] = useState({ rows: null, total: 0, me: null, error: "" });
  const pendingRef = useRef(new Set());

  useEffect(() => {
    let cancelled = false;
    getTopPlayers()
      .then(({ players, me, total }) => {
        if (cancelled) return;
        setState({ rows: mergeRows(new Map(), players), total: total ?? players.length, me, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setState((current) => ({ ...current, error: getApiErrorMessage(err) }));
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
      getPlayerWindow(from, PAGE)
        .then(({ players, total }) => add(players, total))
        .catch((err) => toast.error(getApiErrorMessage(err), { id: "ranking-window" }))
        .finally(() => pendingRef.current.delete(from));
    },
    [add]
  );

  return { ...state, add, ensure };
}
