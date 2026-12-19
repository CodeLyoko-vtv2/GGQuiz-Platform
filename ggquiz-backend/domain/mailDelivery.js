// Luật thuần về kết quả gửi thư (test/mail.test.js).

/**
 * NOT_SENT: chắc chắn thư chưa đi (không kết nối được, sai mật khẩu, máy chủ thư từ chối).
 * UNKNOWN: quá thời hạn hoặc đứt kết nối giữa chừng, thư có thể đã đi.
 */
const MAIL_OUTCOME = { NOT_SENT: "not_sent", UNKNOWN: "unknown" };

// Mã lỗi riêng khi hết thời hạn chờ chung của một lần gửi (services/mail)
const DEADLINE_CODE = "EDEADLINE";

// nodemailer dùng chung các mã này cho cả lỗi trước và sau khi đã chuyển nội dung thư đi
const AMBIGUOUS_CODES = new Set(["ETIMEDOUT", "ESOCKET", "ECONNECTION"]);
const BEFORE_HANDSHAKE_REASONS = new Set(["Connection timeout", "Greeting never received"]);
const BEFORE_HANDSHAKE_SYSCALLS = new Set(["connect", "getaddrinfo"]);

function mailOutcomeOf(error) {
  if (error?.code === DEADLINE_CODE) return MAIL_OUTCOME.UNKNOWN;
  // Máy chủ thư đã trả lời bằng mã lỗi: nó không nhận thư
  if (error?.responseCode || !AMBIGUOUS_CODES.has(error?.code)) return MAIL_OUTCOME.NOT_SENT;
  if (BEFORE_HANDSHAKE_REASONS.has(error.message) || BEFORE_HANDSHAKE_SYSCALLS.has(error.syscall)) {
    return MAIL_OUTCOME.NOT_SENT;
  }
  return MAIL_OUTCOME.UNKNOWN;
}

/** "nguyenvana@gmail.com" -> "ng***@gmail.com" để ghi log mà không lộ địa chỉ. */
function maskEmail(email) {
  const [local = "", domain = ""] = String(email || "").split("@");
  return `${local.slice(0, 2)}***@${domain}`;
}

/** Phần mô tả lỗi được phép ghi log: không có tiêu đề, nội dung hay địa chỉ người nhận. */
function mailErrorSummary(error) {
  const parts = [`code=${error?.code || "-"}`];
  if (error?.command) parts.push(`command=${error.command}`);
  // Câu trả lời của máy chủ thư có thể nhắc lại địa chỉ người nhận, nên chỉ ghi mã
  if (error?.responseCode) parts.push(`response=${error.responseCode}`);
  else if (error?.message) parts.push(`reason=${JSON.stringify(String(error.message).slice(0, 120))}`);
  return parts.join(" ");
}

module.exports = { MAIL_OUTCOME, DEADLINE_CODE, mailOutcomeOf, maskEmail, mailErrorSummary };
