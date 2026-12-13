import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { createSession, sessionReducer, shuffled } from "../domain/studySession";
import { playUiSound } from "../utils/uiSound";
import { stopSpeaking } from "../utils/speech";

/** Phải khớp thời lượng hiệu ứng trong styles/study.css. */
const SLIDE_MS = 260;
const SORT_MS = 560;

/**
 * Phiên học kèm chuyển động giữa hai thẻ.
 * `motion.name`: "" | "out-next" | "out-prev" | "in-next" | "in-prev" | "known" | "learning" | "deal".
 * `deal` tăng mỗi lần chia một xấp mới để hiệu ứng chạy lại.
 */
export default function useStudySession(cards) {
  const [session, dispatch] = useReducer(sessionReducer, cards, createSession);
  const [motion, setMotion] = useState({ name: "", from: 0, deal: 0 });
  const timerRef = useRef(0);
  const busyRef = useRef(false);
  const sessionRef = useRef(session);
  useLayoutEffect(() => {
    sessionRef.current = session;
  });

  const settle = useCallback((name = "") => {
    window.clearTimeout(timerRef.current);
    busyRef.current = false;
    setMotion((current) => ({ name, from: 0, deal: current.deal + (name === "deal" ? 1 : 0) }));
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    if (session.done) playUiSound("complete");
  }, [session.done]);

  /** Chạy hiệu ứng rời đi rồi mới đổi thẻ; trong lúc đó mọi thao tác chuyển thẻ bị bỏ qua. */
  const after = useCallback((name, from, delay, commit) => {
    busyRef.current = true;
    stopSpeaking();
    setMotion((current) => ({ ...current, name, from }));
    timerRef.current = window.setTimeout(commit, delay);
  }, []);

  /** Duyệt từ vựng: `direction` là 1 (thẻ sau) hoặc -1 (thẻ trước). */
  const browse = useCallback(
    (direction) => {
      const { index, deck, done } = sessionRef.current;
      const target = index + direction;
      if (busyRef.current || done || target < 0 || !deck.length) return;
      const suffix = direction > 0 ? "next" : "prev";
      after(`out-${suffix}`, 0, SLIDE_MS, () => {
        if (target >= deck.length) {
          dispatch({ type: "finish" });
          settle();
          return;
        }
        dispatch({ type: "step", index: target });
        setMotion((current) => ({ ...current, name: `in-${suffix}` }));
        timerRef.current = window.setTimeout(() => settle(), SLIDE_MS);
      });
    },
    [after, settle]
  );

  /** Phân loại: `from` là khoảng đã kéo (px) để xấp bài bay tiếp từ đúng chỗ đó. */
  const decide = useCallback(
    (kind, from = 0) => {
      if (busyRef.current || sessionRef.current.done) return;
      playUiSound(kind);
      after(kind, from, SORT_MS, () => {
        dispatch({ type: "decide", kind });
        settle("deal");
      });
    },
    [after, settle]
  );

  const apply = useCallback(
    (action, name = "") => {
      stopSpeaking();
      dispatch(action);
      settle(name);
    },
    [settle]
  );

  const undo = useCallback(() => {
    if (!busyRef.current && sessionRef.current.history.length) apply({ type: "undo" }, "deal");
  }, [apply]);

  return {
    session,
    motion,
    isMoving: () => busyRef.current,
    busy: Boolean(motion.name) && motion.name !== "deal",
    browse,
    decide,
    undo,
    start: (mode) => apply({ type: "start", mode }, mode === "classify" ? "deal" : ""),
    restart: () => apply({ type: "restart" }),
    focusLearning: () => apply({ type: "focusLearning" }, "deal"),
    backToLast: () => (session.mode === "classify" ? undo() : apply({ type: "backToLast" })),
    toggleShuffle: () => {
      const order = session.shuffled ? null : shuffled(session.cards);
      apply({ type: "shuffle", order });
      return Boolean(order);
    },
  };
}
