/**
 * Khi nào giám thị được bắt đầu, kết thúc hoặc hủy một phòng thi thật. Hàm thuần túy: máy chủ chặn,
 * web dùng cùng quy tắc để khóa nút kèm lời giải thích.
 * @param {{ status: string, remainingSeconds: number, total: number, finished: number }} state
 *   total = số thí sinh trong phòng, finished = số bài đã nộp (kể cả bỏ cuộc).
 */
export function liveExamBlocks({ status, remainingSeconds = 0, total = 0, finished = 0 }) {
  const ended = status === "ended";
  const lobby = status === "lobby";
  return {
    start: ended ? "ENDED" : !lobby ? "RUNNING" : total < 1 ? "NO_CANDIDATES" : null,
    // Hết giờ thì máy chủ tự kết thúc; còn giờ thì chỉ kết thúc được khi mọi thí sinh đã nộp
    end: ended ? "ENDED" : lobby ? "NOT_STARTED" : remainingSeconds > 0 && finished < total ? "PENDING_SUBMISSIONS" : null,
    cancel: lobby ? null : ended ? "ENDED" : "RUNNING",
  };
}

/**
 * Phòng đang diễn ra mà mọi thí sinh đã nộp (hoặc bỏ cuộc) thì tự kết thúc, như khi đồng hồ về 00:00,
 * để giám thị không phải bấm "Kết thúc bài thi". Phòng không có thí sinh thì không tự đóng.
 */
export function shouldAutoEnd({ status, total = 0, finished = 0 }) {
  return status === "live" && total > 0 && finished >= total;
}
