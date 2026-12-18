// Khối lớp của sách. Thuần túy, không đọc ghi cơ sở dữ liệu.
// Web (src/domain/bookGrades.js) và admin (src/domain/bookGrades.js) lặp lại PRESET_GRADES và cách chuẩn hóa;
// test/bookGrades.sync.test.js bắt ba bản phải khớp nhau.
const { HttpError } = require("../services/httpError");

const MAX_CUSTOM_LENGTH = 40;

/** Danh sách gợi ý cố định, theo đúng thứ tự hiển thị. Mọi tên khác là khối lớp tự nhập. */
const PRESET_GRADES = [...Array.from({ length: 12 }, (_, index) => `Lớp ${index + 1}`), "Đại học"];

/** Bỏ khoảng trắng thừa ở hai đầu và giữa các chữ. */
const cleanGrade = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
/** Khóa so sánh: hai tên chỉ khác hoa / thường hoặc khoảng trắng là một khối lớp. */
const gradeKey = (value) => cleanGrade(value).toLocaleLowerCase("vi");

const PRESET_BY_KEY = new Map(PRESET_GRADES.map((grade) => [gradeKey(grade), grade]));
// "Khác" từng là một nhóm gộp; nay mỗi khối lớp phải có tên thật nên không nhận chữ này làm tên
const RESERVED = new Set(["khác"]);

/**
 * Giá trị khối lớp để lưu: mục có sẵn (đúng chữ hoa / thường chuẩn) hoặc tên tự nhập đã chuẩn hóa.
 * Tên tự nhập được lưu nguyên văn làm `grade` và hiện đúng như vậy ở mọi nơi.
 */
function readGrade(raw) {
  const text = cleanGrade(raw);
  if (!text) throw new HttpError(400, "Vui lòng chọn khối lớp");
  const preset = PRESET_BY_KEY.get(gradeKey(text));
  if (preset) return preset;
  if (RESERVED.has(gradeKey(text))) throw new HttpError(400, "Hãy nhập tên khối lớp cụ thể, ví dụ Thạc sĩ");
  if (text.length > MAX_CUSTOM_LENGTH) {
    throw new HttpError(400, `Tên khối lớp tối đa ${MAX_CUSTOM_LENGTH} ký tự`);
  }
  return text;
}

const isPresetGrade = (grade) => PRESET_BY_KEY.has(gradeKey(grade));

module.exports = { MAX_CUSTOM_LENGTH, PRESET_GRADES, cleanGrade, gradeKey, readGrade, isPresetGrade };
