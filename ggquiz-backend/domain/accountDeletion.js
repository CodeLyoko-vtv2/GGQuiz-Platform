// Xóa tài khoản có thời gian chờ: yêu cầu xóa → 7 ngày được khôi phục (đăng nhập lại) → xóa hẳn.
// Hàm thuần túy, kiểm thử ở test/accountDeletion.test.js.

const GRACE_DAYS = 7;
const DAY_MS = 86400000;
// Từ khóa phải gõ đúng để xác nhận (không dịch, giống chữ XÓA ở các hộp xác nhận khác)
const CONFIRM_WORD = "XÓA TÀI KHOẢN";

/** Mốc tài khoản bị xóa hẳn, tính từ lúc yêu cầu. */
const purgeAt = (requestedAt) => new Date(new Date(requestedAt).getTime() + GRACE_DAYS * DAY_MS);

/** Còn trong 7 ngày khôi phục không. */
const canRestore = (requestedAt, now = new Date()) => Boolean(requestedAt) && purgeAt(requestedAt) > now;

/** Người dùng gõ đúng từ khóa (không phân biệt hoa thường, bỏ khoảng trắng thừa; chấp nhận cả bản không dấu). */
function confirmMatches(typed) {
  const clean = String(typed || "").trim().replace(/\s+/g, " ").toUpperCase();
  const plain = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/Đ/g, "D");
  return clean === CONFIRM_WORD || plain(clean) === plain(CONFIRM_WORD);
}

module.exports = { GRACE_DAYS, CONFIRM_WORD, purgeAt, canRestore, confirmMatches };
