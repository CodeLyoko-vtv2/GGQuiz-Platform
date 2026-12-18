/**
 * Khi nào giám thị được bắt đầu, kết thúc hoặc hủy phòng thi thật. Hàm thuần túy, lặp lại đúng quy tắc của
 * máy chủ (luật dùng chung ở shared/rules/liveExamGuards.js): web khóa nút kèm lời giải thích, máy chủ chặn lần nữa.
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

export { liveExamBlocks, shouldAutoEnd } from "../../../shared/rules/liveExamGuards.js";
