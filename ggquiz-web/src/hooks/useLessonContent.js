import { useEffect, useRef, useState } from "react";
import { getTextbookLesson } from "../api/curriculumApi";
import { featureErrorMessage } from "../api/featureError";

/** Bài tập của tiểu mục đang chọn; mục đã mở thì giữ lại để chuyển qua lại không phải tải lại. */
export default function useLessonContent(bookId, lessonId) {
  const cache = useRef(new Map());
  const [state, setState] = useState({ key: "", data: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  const key = lessonId ? `${bookId}:${lessonId}` : "";

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    const cached = cache.current.get(key);
    const pending = cached ? Promise.resolve(cached) : getTextbookLesson(bookId, lessonId);
    pending
      .then((data) => {
        cache.current.set(key, data);
        if (!cancelled) setState({ key, data, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setState({ key, data: null, error: featureErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [key, bookId, lessonId, attempt]);

  const current = state.key === key ? state : { data: null, error: "" };
  return {
    content: current.data,
    error: current.error,
    retry: () => {
      setState({ key: "", data: null, error: "" });
      setAttempt((value) => value + 1);
    },
  };
}
