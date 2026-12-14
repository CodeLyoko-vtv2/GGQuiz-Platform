// Báo cáo vi phạm và phản hồi & góp ý (hàm thuần túy). Mã lý do, phân loại và trạng thái được lưu nguyên;
// nhãn hiển thị nằm ở web (domain/support.js) và admin, đổi mã thì sửa cả ba nơi.
const { HttpError } = require("../services/httpError");

const REPORT_REASONS = ["offensive_identity", "bad_content", "harassment", "cheating_spam", "other"];
const FEEDBACK_CATEGORIES = ["bug", "feature", "idea"];
const SUPPORT_STATUSES = ["pending", "resolved", "dismissed"];

const MAX_TEXT = 2000;
const MIN_FEEDBACK = 8;
const MIN_REPORT_DETAIL = 8;
const MAX_EVIDENCE = 4;
const MAX_EVIDENCE_MB = 5;
/** Số lần gửi tối đa của một tài khoản trong một giờ, cho mỗi loại: ảnh chiếm đĩa nên không để gửi vô hạn. */
const HOURLY_LIMIT = 10;

const cleanText = (value) => String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, MAX_TEXT);

function readReport(body = {}) {
  const reason = String(body.reason || "");
  if (!REPORT_REASONS.includes(reason)) throw new HttpError(400, "Hãy chọn lý do vi phạm", { field: "reason" });
  const detail = cleanText(body.detail);
  if (detail.length < MIN_REPORT_DETAIL) {
    throw new HttpError(400, `Mô tả chi tiết cần ít nhất ${MIN_REPORT_DETAIL} ký tự`, { field: "detail" });
  }
  return { reason, detail };
}

function readFeedback(body = {}) {
  const category = String(body.category || "");
  if (!FEEDBACK_CATEGORIES.includes(category)) {
    throw new HttpError(400, "Hãy chọn danh mục phản hồi", { field: "category" });
  }
  const message = cleanText(body.message);
  if (message.length < MIN_FEEDBACK) {
    throw new HttpError(400, `Nội dung phản hồi cần ít nhất ${MIN_FEEDBACK} ký tự`, { field: "message" });
  }
  return { category, message };
}

function readStatus(value) {
  if (!SUPPORT_STATUSES.includes(value)) throw new HttpError(400, "Trạng thái không hợp lệ");
  return value;
}

module.exports = {
  REPORT_REASONS,
  FEEDBACK_CATEGORIES,
  SUPPORT_STATUSES,
  MAX_EVIDENCE,
  MAX_EVIDENCE_MB,
  HOURLY_LIMIT,
  readReport,
  readFeedback,
  readStatus,
};
