// Danh sách email nhận thư chia sẻ (hàm thuần túy). Web có bản tương ứng ở ggquiz-web/src/domain/shareRecipients.js.
const EMAIL_PATTERN = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/;
const EMAIL_MAX = 254;

/** Chữ thường, bỏ trùng; trả về { emails, invalid }. Không giới hạn số lượng. */
function readRecipients(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const unique = [...new Set(list.map((item) => String(item || "").trim().toLowerCase()).filter(Boolean))];
  const isValid = (email) => email.length <= EMAIL_MAX && EMAIL_PATTERN.test(email);
  return { emails: unique.filter(isValid), invalid: unique.filter((email) => !isValid(email)) };
}

module.exports = { readRecipients };
