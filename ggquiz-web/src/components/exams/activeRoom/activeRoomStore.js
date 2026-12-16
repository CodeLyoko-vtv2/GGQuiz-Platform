// Mỗi tài khoản chỉ ở một phòng thi thật tại một thời điểm (máy chủ chặn bằng 409 ACTIVE_ROOM).
// Trước khi mở / vào phòng, web hỏi máy chủ phòng đang hoạt động và hiện hộp thoại có nút quay lại phòng đó.
import { useSyncExternalStore } from "react";
import { activeRoomOf, getActiveRoom } from "../../../api/liveExamApi";

let current = null;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export function showActiveRoom(active) {
  current = active || null;
  emit();
}

export function closeActiveRoom() {
  showActiveRoom(null);
}

export function useActiveRoomNotice() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current
  );
}

/**
 * Kiểm tra phía web trước khi mở / vào phòng. `allow(active)` = phòng đang hoạt động chính là phòng muốn vào.
 * Trả về true (và hiện hộp thoại) nếu bị chặn. Máy chủ cũ chưa có /live-exams/active thì để máy chủ quyết.
 */
export async function blockedByActiveRoom(allow = () => false) {
  try {
    const active = await getActiveRoom();
    if (active && !allow(active)) {
      showActiveRoom(active);
      return true;
    }
  } catch {
    // Không kiểm tra được: máy chủ vẫn chặn và trả 409 ACTIVE_ROOM
  }
  return false;
}

/** Lỗi 409 ACTIVE_ROOM của máy chủ thì hiện hộp thoại và trả về true. */
export function handleActiveRoomError(error) {
  const active = activeRoomOf(error);
  if (!active) return false;
  showActiveRoom(active);
  return true;
}
