import { useCallback, useEffect, useState } from "react";
import { currentAccountId } from "../components/ai/aiActiveChat";
import {
  emptyDraft,
  readDraft,
  removeDraftItem,
  setDraftItem,
  setDraftOverall,
} from "../domain/appealDraft";

const keyOf = (sessionId) => `gg_appeal_draft:${currentAccountId()}:${sessionId}`;

function load(key) {
  try {
    return readDraft(JSON.parse(localStorage.getItem(key) || "null"));
  } catch {
    return emptyDraft();
  }
}

/**
 * Đơn phúc khảo nháp của một lượt thi thật (domain/appealDraft.js), giữ trong localStorage theo tài khoản và
 * lượt thi: tải lại trang không mất các câu đã chọn. Gửi xong (hoặc máy chủ báo đã gửi) thì `clear()`.
 */
export default function useBatchAppealDraft(sessionId) {
  const key = keyOf(sessionId);
  const [state, setState] = useState(() => ({ key, draft: load(key) }));
  // Đổi lượt thi: đọc đơn của lượt đó (so ngay lúc vẽ để không hiện nhầm đơn của lượt trước)
  const draft = state.key === key ? state.draft : load(key);

  useEffect(() => {
    if (state.key !== key) return;
    try {
      if (Object.keys(state.draft.items).length || state.draft.overall) {
        localStorage.setItem(key, JSON.stringify(state.draft));
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // Trình duyệt chặn bộ nhớ: đơn vẫn dùng được cho tới khi rời trang
    }
  }, [key, state]);

  const update = useCallback(
    (change) => setState((prev) => ({ key, draft: change(prev.key === key ? prev.draft : load(key)) })),
    [key]
  );

  return {
    draft,
    setItem: useCallback((questionId, reason) => update((d) => setDraftItem(d, questionId, reason)), [update]),
    removeItem: useCallback((questionId) => update((d) => removeDraftItem(d, questionId)), [update]),
    setOverall: useCallback((overall) => update((d) => setDraftOverall(d, overall)), [update]),
    clear: useCallback(() => update(() => emptyDraft()), [update]),
  };
}
