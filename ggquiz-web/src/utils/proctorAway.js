// Ghi nhớ (trong localStorage, nên còn sau khi tải lại trang) giám thị đã rời trang quản lý một phòng thi
// đang tính giờ. components/exams/ProctorSessionMonitor.jsx đọc nó để nhắc quay lại mỗi 5 phút.
import { readAwayRecord } from "../domain/proctorAway";

const KEY = "gg_proctor_away";
const EVENT = "ggquiz:proctor-away";

function write(record) {
  try {
    if (record) localStorage.setItem(KEY, JSON.stringify(record));
    else localStorage.removeItem(KEY);
  } catch {
    // Bộ nhớ trình duyệt bị chặn: vẫn báo cho bộ theo dõi đang mở trong thẻ này
  }
  window.dispatchEvent(new Event(EVENT));
}

export function readAway() {
  try {
    return readAwayRecord(JSON.parse(localStorage.getItem(KEY) || "null"));
  } catch {
    return null;
  }
}

/**
 * Giám thị vừa rời phòng `sessionId`. Đã có bản ghi của chính phòng đó thì giữ mốc nhắc cũ.
 * `remindNow`: nhắc ngay ở lần kiểm tra kế tiếp (mở ứng dụng ở thẻ khác khi phòng vẫn đang thi).
 */
export function markAway({ sessionId, userId = null, examTitle = "", code = "" }, { remindNow = false } = {}) {
  const current = readAway();
  if (current && current.sessionId === Number(sessionId)) return;
  const now = Date.now();
  write({ sessionId: Number(sessionId), userId, examTitle, code, since: now, lastPromptAt: remindNow ? 0 : now });
}

/** Đã nhắc xong một lần: đếm lại 5 phút từ bây giờ. */
export function markPrompted() {
  const current = readAway();
  if (current) write({ ...current, lastPromptAt: Date.now() });
}

/** Giám thị đã quay lại phòng, hoặc phòng đã kết thúc. Không truyền `sessionId` thì xóa mọi bản ghi. */
export function clearAway(sessionId = null) {
  const current = readAway();
  if (!current) return;
  if (sessionId !== null && current.sessionId !== Number(sessionId)) return;
  write(null);
}

export function subscribeAway(listener) {
  const onStorage = (event) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
