// Thông tin chung của một bí kíp (môn học, khối / lớp, thời gian): đọc và kiểm tra giá trị gửi lên. Hàm thuần túy.
// Web có danh sách lựa chọn riêng (ggquiz-web/src/domain/examMeta.js); máy chủ nhận cả giá trị tự nhập ("Khác").

// Khối / lớp nhận cả nội dung tự nhập ("TOEIC", "Đại học"...); chuỗi rỗng = "Tự chọn"
const { GRADE_MAX_LENGTH, SUBJECT_MAX_LENGTH, MIN_DURATION, MAX_DURATION } = require("../../shared/rules/examMeta.js");

const collapse = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

/** Khối / lớp đã chuẩn hóa ("" = không gắn), hoặc null nếu quá dài. */
function readGrade(raw) {
  const grade = collapse(raw);
  return grade.length <= GRADE_MAX_LENGTH ? grade : null;
}

/** Môn học đã chuẩn hóa (null = chưa chọn), hoặc undefined nếu quá dài. */
function readSubject(raw) {
  const subject = collapse(raw);
  if (!subject) return null;
  return subject.length <= SUBJECT_MAX_LENGTH ? subject : undefined;
}

/** Số phút làm bài, hoặc null nếu không phải số nguyên trong khoảng cho phép. */
function readDuration(raw) {
  const minutes = Number(raw);
  return Number.isInteger(minutes) && minutes >= MIN_DURATION && minutes <= MAX_DURATION ? minutes : null;
}

module.exports = {
  GRADE_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  MIN_DURATION,
  MAX_DURATION,
  readGrade,
  readSubject,
  readDuration,
};
