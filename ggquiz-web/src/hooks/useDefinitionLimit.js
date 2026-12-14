import { useMemo, useState } from "react";
import { limitToDefinition } from "../domain/singleDefinition";
import useFeatureLock from "./useFeatureLock";

const keyOf = (setId) => `gg_single_definition_${setId}`;

function readIndex(setId) {
  try {
    return Number(localStorage.getItem(keyOf(setId))) || 0;
  } catch {
    return 0;
  }
}

/**
 * Bộ thẻ nhiều định nghĩa mà chưa mở khóa 1:N thì chỉ học với một định nghĩa tự chọn.
 * Trả về { limited, index, choose, unlock, cards, targets }.
 */
export default function useDefinitionLimit(setId, cards, targets) {
  const { locked, open } = useFeatureLock("multi_definition");
  const [picked, setPicked] = useState(() => ({ setId, index: readIndex(setId) }));
  const limited = locked && targets.length > 1;
  const stored = picked.setId === setId ? picked.index : readIndex(setId);
  const index = stored < targets.length ? stored : 0;
  const targetKey = targets.join(",");

  const view = useMemo(
    () => (limited ? limitToDefinition(cards, targets, index) : { cards, targets }),
    // targets dựng lại mỗi lần vẽ; targetKey đủ để so
    [limited, cards, targetKey, index]
  );

  const choose = (next) => {
    setPicked({ setId, index: next });
    try {
      localStorage.setItem(keyOf(setId), String(next));
    } catch {
      // Không lưu được thì lựa chọn chỉ giữ trong lượt xem này
    }
  };

  return { limited, index, choose, unlock: open, ...view };
}
