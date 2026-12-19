// Phân loại tài khoản để dọn tài khoản ảo (scripts/audit-accounts.js). Thuần, không I/O (test/accountAudit.test.js).
//
// Ba nhóm:
//  - keep:   giữ nguyên (email thật đã xác nhận, Quản trị viên, email trong danh sách giữ, có giao dịch nạp tiền đã trả).
//  - delete: đề xuất xóa: email sai định dạng, tên miền dành cho thử nghiệm / không tồn tại, hộp thư dùng một lần,
//            hoặc đăng ký mà không xác nhận mã OTP quá hạn.
//  - review: nghi ngờ nhưng có thể là người thật (tên hộp thư kiểu "test123" trên Gmail, tài khoản cũ chưa từng xác nhận):
//            chỉ liệt kê, người vận hành tự quyết.
// Không bao giờ tự xóa: script chỉ xóa đúng các id được truyền vào sau khi người vận hành đã đọc báo cáo.

const { isPendingVerification } = require("./accountState");

const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

// RFC 2606 / 6761 và các tên miền hay dùng để thử
const RESERVED_SUFFIXES = [".test", ".example", ".invalid", ".localhost", ".local", ".localdomain", ".internal", ".lan"];
const RESERVED_DOMAINS = new Set([
  "example.com", "example.org", "example.net", "example.vn",
  "test.com", "test.vn", "test.net", "test.org", "testing.com",
  "yourdomain.com", "ggquiz.local", "ggquiz.invalid", "localhost",
]);

// Hộp thư dùng một lần phổ biến
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "sharklasers.com", "grr.la",
  "10minutemail.com", "10minutemail.net", "yopmail.com", "yopmail.net", "tempmail.com", "temp-mail.org",
  "tempmailo.com", "trashmail.com", "dispostable.com", "getnada.com", "maildrop.cc", "throwawaymail.com",
  "fakeinbox.com", "emailondeck.com", "mohmal.com", "moakt.com", "mintemail.com", "mytemp.email",
  "tempr.email", "discard.email", "spamgourmet.com", "mailnesia.com", "burnermail.io", "inboxkitten.com",
  "1secmail.com", "1secmail.net", "emailfake.com", "fakemail.net", "tmpmail.org", "tmail.ws",
]);

// Tên hộp thư trông như dữ liệu thử
const TEST_LOCAL = /^(test|tester|testing|demo|dummy|fake|sample|abc|abcd|abc123|asdf|asdfgh|qwe|qwerty|aaa+|xxx+|user|admin|example|foo|bar|temp|tmp)[._-]?\d*$/i;

/** Khung giờ hết hạn của liên kết / mã xác nhận đăng ký (authController VERIFY_HOURS). */
const VERIFY_HOURS = 24;

const domainOf = (email) => String(email || "").split("@")[1]?.toLowerCase() || "";
const localOf = (email) => String(email || "").split("@")[0] || "";

/** Lý do của email (không xét trạng thái tài khoản), hoặc "". */
function emailProblem(email) {
  const value = String(email || "").trim();
  if (!value || value.length > 254 || !EMAIL_PATTERN.test(value) || value.includes("..")) return "invalid_format";
  const domain = domainOf(value);
  if (RESERVED_DOMAINS.has(domain) || RESERVED_SUFFIXES.some((suffix) => domain.endsWith(suffix))) return "reserved_domain";
  if (DISPOSABLE_DOMAINS.has(domain)) return "disposable_domain";
  return "";
}

const REASON_LABELS = {
  invalid_format: "Email sai định dạng",
  reserved_domain: "Tên miền thử nghiệm / không nhận thư được",
  disposable_domain: "Hộp thư dùng một lần",
  pending_expired: "Đăng ký nhưng không nhập mã OTP, đã quá hạn xác nhận",
  pending_active: "Đang chờ xác nhận OTP (còn hạn)",
  legacy_unverified: "Tài khoản cũ chưa từng xác nhận email",
  test_local: "Tên hộp thư giống dữ liệu thử",
  admin: "Quản trị viên",
  keep_list: "Có trong danh sách giữ lại",
  paid: "Có giao dịch nạp tiền đã thanh toán",
  verified: "Email thật đã xác nhận",
};

/**
 * Phân loại một tài khoản.
 * `user`: { id, email, role, isVerified, verificationToken, createdAt, paidOrders? }
 * `options`: { keepEmails: Set<string> (chữ thường), now: Date }
 * Trả về { verdict: "keep"|"delete"|"review", reasons: string[] }.
 */
function classifyAccount(user, { keepEmails = new Set(), now = new Date() } = {}) {
  const email = String(user.email || "").trim().toLowerCase();
  if (user.role === "ADMIN") return { verdict: "keep", reasons: ["admin"] };
  if (keepEmails.has(email)) return { verdict: "keep", reasons: ["keep_list"] };
  if (Number(user.paidOrders) > 0) return { verdict: "keep", reasons: ["paid"] };

  const reasons = [];
  const problem = emailProblem(email);
  if (problem) reasons.push(problem);

  const pending = isPendingVerification(user);
  if (pending) {
    const ageHours = (now.getTime() - new Date(user.createdAt).getTime()) / 3600000;
    reasons.push(ageHours > VERIFY_HOURS ? "pending_expired" : "pending_active");
  } else if (!user.isVerified) {
    reasons.push("legacy_unverified");
  }
  if (!problem && TEST_LOCAL.test(localOf(email))) reasons.push("test_local");

  if (problem || reasons.includes("pending_expired")) return { verdict: "delete", reasons };
  if (reasons.length) return { verdict: "review", reasons };
  return { verdict: "keep", reasons: ["verified"] };
}

/** Đọc danh sách email giữ lại từ chuỗi "a@x.com,b@y.com". */
const parseEmailList = (raw) =>
  new Set(
    String(raw || "")
      .split(/[,;\s]+/)
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
  );

/** Đọc "--ids=1,2,3" thành mảng số nguyên dương không trùng. */
const parseIdList = (raw) => [
  ...new Set(
    String(raw || "")
      .split(/[,;\s]+/)
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0)
  ),
];

module.exports = { REASON_LABELS, emailProblem, classifyAccount, parseEmailList, parseIdList };
