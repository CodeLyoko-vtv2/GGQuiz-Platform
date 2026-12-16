// Khi nào giám thị được bắt đầu, kết thúc hoặc hủy một phòng thi thật. Hàm thuần túy.
// Web lặp lại đúng các quy tắc này để khóa nút kèm lời giải thích (ggquiz-web/src/domain/liveExamGuards.js).

/**
 * Lý do chặn từng thao tác (null = được phép).
 * @param {{ status: string, remainingSeconds: number, total: number, finished: number }} state
 *   total = số thí sinh trong phòng, finished = số bài đã nộp (kể cả bỏ cuộc).
 */
function liveExamBlocks({ status, remainingSeconds = 0, total = 0, finished = 0 }) {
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
function shouldAutoEnd({ status, total = 0, finished = 0 }) {
  return status === "live" && total > 0 && finished >= total;
}

const MESSAGES = {
  start: {
    ENDED: "Kỳ thi đã kết thúc",
    RUNNING: "Kỳ thi đang tính giờ",
    NO_CANDIDATES: "Chưa có thí sinh nào vào phòng thi. Hãy chờ ít nhất một thí sinh rồi bắt đầu tính giờ.",
  },
  end: {
    ENDED: "Kỳ thi đã kết thúc",
    NOT_STARTED: "Kỳ thi chưa bắt đầu. Muốn đóng phòng thì hãy hủy phòng thi.",
    PENDING_SUBMISSIONS: "Vẫn còn thí sinh chưa nộp bài và thời gian làm bài vẫn còn.",
  },
  cancel: {
    ENDED: "Kỳ thi đã kết thúc",
    RUNNING: "Kỳ thi đã bắt đầu tính giờ nên không hủy được. Hãy kết thúc bài thi.",
  },
};

/** Thông báo lỗi (tiếng Việt) cho lý do chặn, hoặc null. */
function blockMessage(action, reason) {
  return reason ? MESSAGES[action]?.[reason] || "Thao tác không hợp lệ" : null;
}

module.exports = { liveExamBlocks, blockMessage, shouldAutoEnd };
