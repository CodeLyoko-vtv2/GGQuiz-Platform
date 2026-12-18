// Giám thị rời trang quản lý phòng khi kỳ thi đang tính giờ: khi nào nhắc quay lại. Hàm thuần túy.

/** Nhắc giám thị quay lại phòng thi mỗi 5 phút. */
export const REMIND_MS = 5 * 60 * 1000;

/** Đường dẫn hiện tại có phải trang quản lý của phòng `sessionId` (/live/:id, không phải /live/:id/take). */
export function isRoomPath(pathname, sessionId) {
  const match = /^\/live\/(\d+)\/?$/.exec(String(pathname || ""));
  return Boolean(match) && Number(match[1]) === Number(sessionId);
}

/** Đã tới lúc bật nhắc nhở chưa (mốc là lần nhắc gần nhất, hoặc lúc rời phòng). */
export function shouldRemind({ now, lastPromptAt = 0, interval = REMIND_MS }) {
  return now - (Number(lastPromptAt) || 0) >= interval;
}

/** Một bản ghi "đang rời phòng" đọc từ bộ nhớ trình duyệt, hoặc null nếu hỏng. */
export function readAwayRecord(raw) {
  if (!raw || typeof raw !== "object") return null;
  const sessionId = Number(raw.sessionId);
  if (!Number.isInteger(sessionId) || sessionId <= 0) return null;
  return {
    sessionId,
    userId: raw.userId ?? null,
    examTitle: String(raw.examTitle || ""),
    code: String(raw.code || ""),
    since: Number(raw.since) || 0,
    lastPromptAt: Number(raw.lastPromptAt) || 0,
  };
}
