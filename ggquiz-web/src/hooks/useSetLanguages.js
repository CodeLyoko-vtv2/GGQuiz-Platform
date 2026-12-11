import { useCallback, useMemo, useState } from "react";
import { MAX_TARGET_LANGUAGES } from "../domain/cardLanguages";

// Giữ đủ 4 ô để giảm rồi tăng lại số lượng không mất ngôn ngữ đã chọn
function toState({ source, targets }) {
  return {
    source: source || "",
    count: Math.min(MAX_TARGET_LANGUAGES, Math.max(1, targets?.length || 1)),
    slots: Array.from({ length: MAX_TARGET_LANGUAGES }, (_, i) => targets?.[i] || ""),
  };
}

/** Ô đang ẩn có thể trùng ngôn ngữ vừa chọn ở ô trước: khi hiện lại thì để trống. */
const visibleTargets = (slots, count) =>
  slots.slice(0, count).map((code, i, list) => (list.indexOf(code) < i ? "" : code));

/**
 * Ngôn ngữ của học phần đang soạn. "" là chưa chọn.
 * `initial` và `reset` nhận { source, targets }.
 */
export default function useSetLanguages(initial) {
  const [state, setState] = useState(() => toState(initial));
  const targets = useMemo(() => visibleTargets(state.slots, state.count), [state]);

  const setSource = useCallback((source) => setState((prev) => ({ ...prev, source })), []);
  const setCount = useCallback(
    (count) =>
      setState((prev) => ({
        ...prev,
        count,
        // Ghi lại phần đang hiện (đã bỏ trùng) trước khi đổi số lượng
        slots: prev.slots.map((code, i) =>
          i < prev.count ? visibleTargets(prev.slots, prev.count)[i] : code
        ),
      })),
    []
  );
  const setTarget = useCallback(
    (index, code) =>
      setState((prev) => ({
        ...prev,
        slots: prev.slots.map((value, i) => (i === index ? code : value)),
      })),
    []
  );
  const reset = useCallback((next) => setState(toState(next)), []);

  return { source: state.source, targets, setSource, setCount, setTarget, reset };
}
