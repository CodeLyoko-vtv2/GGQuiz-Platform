// Khi nào giám thị được bắt đầu, kết thúc hoặc hủy một phòng thi thật: luật thuần nằm ở shared/rules/liveExamGuards.js
// (web dùng cùng bản để khóa nút kèm lời giải thích). Ở đây chỉ còn thông báo lỗi tiếng Việt của máy chủ.
const { liveExamBlocks, shouldAutoEnd } = require("../../shared/rules/liveExamGuards.js");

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
