/**
 * Khi nào giám thị được bắt đầu, kết thúc hoặc hủy phòng thi thật. Hàm thuần túy, lặp lại đúng quy tắc của
 * máy chủ (ggquiz-backend/domain/liveExamGuards.js; đổi cả hai): web khóa nút kèm lời giải thích, máy chủ chặn lần nữa.
 */

/** Phòng thi (GET /live-exams/:id của giám thị) → { status, remainingSeconds, total, finished }. */
export function guardStateOf(session) {
  const stats = session?.stats || {};
  return {
    status: session?.status || "lobby",
    remainingSeconds: Number(session?.remainingSeconds) || 0,
    total: Number(stats.total) || 0,
    // Bỏ cuộc cũng là đã nộp (bài 0 điểm)
    finished: (Number(stats.submitted) || 0) + (Number(stats.quit) || 0),
  };
}

/** Lý do chặn từng thao tác (null = được phép). */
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
