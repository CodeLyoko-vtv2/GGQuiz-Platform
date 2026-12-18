// Câu trả lời của POST /ai/draft khi xin luồng (`stream: true`): mỗi dòng một JSON,
// "progress" khi trích đề dài theo cụm, dòng cuối "result" là kết quả. Máy chủ không cần
// báo tiến độ (hoặc còn chạy mã cũ) thì trả JSON thường như trước.

/** Các dòng JSON đọc được trong phần văn bản đã nhận (bỏ dòng cuối còn dang dở). */
export function streamEvents(text) {
  return String(text || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter((event) => event && typeof event === "object");
}

/** Tiến độ mới nhất { found, total, done, chunks }, hoặc null nếu chưa có. */
export function latestProgress(text) {
  const events = streamEvents(text).filter((event) => event.event === "progress");
  const last = events[events.length - 1];
  if (!last) return null;
  const count = (value) => Math.max(0, Math.floor(Number(value) || 0));
  return { found: count(last.found), total: count(last.total), done: count(last.done), chunks: count(last.chunks) };
}

/**
 * Kết quả cuối: { status, data }. `data` đã là đối tượng (JSON thường) hoặc là văn bản luồng.
 * Luồng không có dòng "result" (mất kết nối giữa chừng) thì status 0.
 */
export function readDraftResult(data, httpStatus = 200) {
  if (data && typeof data === "object") return { status: httpStatus, data };
  const text = String(data || "");
  try {
    const whole = JSON.parse(text);
    // JSON thường (không có trường event) từ máy chủ không cần báo tiến độ
    if (whole && typeof whole === "object" && !whole.event) return { status: httpStatus, data: whole };
  } catch {
    // là luồng nhiều dòng
  }
  const result = streamEvents(text).find((event) => event.event === "result");
  if (!result) return { status: 0, data: null };
  const { event: _event, status, ...rest } = result;
  return { status: Number(status) || httpStatus, data: rest };
}
