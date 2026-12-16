// Loại sách (lưu ở Textbook.subtitle). Thuần túy. Admin gợi ý đúng danh sách này trong ô combobox
// (ggquiz-admin/src/domain/textbook.js), web dịch và lọc theo nó (ggquiz-web/src/domain/textbook.js): đổi cả ba.
const { HttpError } = require("../services/httpError");

const BOOK_TYPES = ["Sách giáo khoa", "Sách bài tập", "Sách tham khảo", "Sách giáo viên", "Sách tự học", "Sách hướng dẫn"];

// Tên cũ trước khi có danh sách trên: dữ liệu cũ vẫn đọc được, lưu lại thì đổi sang tên mới
const LEGACY_BOOK_TYPES = { "Sách học sinh": "Sách giáo khoa", "Tài liệu": "Sách tham khảo" };

const MAX_BOOK_TYPE = 60;
const fold = (value) => String(value).trim().replace(/\s+/g, " ").toLowerCase();
const BY_FOLDED = new Map([
  ...BOOK_TYPES.map((type) => [fold(type), type]),
  ...Object.entries(LEGACY_BOOK_TYPES).map(([old, type]) => [fold(old), type]),
]);

/** Loại sách để lưu: một mục có sẵn (đúng chữ hoa / thường), tên cũ đổi sang tên mới, hoặc tên tự gõ. */
function readBookType(raw) {
  const text = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!text) throw new HttpError(400, "Vui lòng chọn loại sách");
  const preset = BY_FOLDED.get(fold(text));
  if (preset) return preset;
  if (text.length > MAX_BOOK_TYPE) throw new HttpError(400, `Loại sách tối đa ${MAX_BOOK_TYPE} ký tự`);
  return text;
}

module.exports = { BOOK_TYPES, LEGACY_BOOK_TYPES, MAX_BOOK_TYPE, readBookType };
