/** Tách danh sách email dán vào hộp Chia sẻ (hàm thuần túy). Máy chủ kiểm tra lại ở domain/shareRecipients.js. */
const EMAIL_PATTERN = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/;
const EMAIL_MAX = 254;

// Dấu bọc hay đi kèm khi chép từ danh bạ: "Tên" <a@b.com>, (a@b.com), 'a@b.com'.
const unwrap = (token) => token.replace(/^[<("']+|[>)"'.]+$/g, "");

/**
 * Ngăn bởi dấu phẩy, chấm phẩy, dấu cách hoặc xuống dòng. Số lượng không giới hạn.
 * Trả về { emails: hợp lệ và không trùng, invalid: mục sai định dạng, duplicates: số mục lặp đã bỏ }.
 */
export function parseRecipients(text) {
  const tokens = String(text || "")
    .split(/[\s,;，；]+/)
    .map((token) => unwrap(token).toLowerCase())
    .filter(Boolean);
  const unique = [...new Set(tokens)];
  const isValid = (email) => email.length <= EMAIL_MAX && EMAIL_PATTERN.test(email);
  return {
    emails: unique.filter(isValid),
    invalid: unique.filter((email) => !isValid(email)),
    duplicates: tokens.length - unique.length,
  };
}
