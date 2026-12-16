// Mở / đóng phòng luyện hội thoại từ bất cứ đâu trong MainLayout (bảng Siêu thú, khung chat, trang bộ thẻ).
import { useSyncExternalStore } from "react";

let request = null;
const listeners = new Set();

function set(next) {
  request = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** `{ companionId?, studySetId? }`: Siêu thú muốn gọi (mặc định chủ chiến) và bộ thẻ làm đề tài. */
export const openRoleplay = (options = {}) => set({ ...options, key: Date.now() });
export const closeRoleplay = () => set(null);

export const useRoleplayRequest = () => useSyncExternalStore(subscribe, () => request);
