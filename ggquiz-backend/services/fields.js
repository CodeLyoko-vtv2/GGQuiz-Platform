// Đọc và kiểm tra trường nhập của phần biên soạn Thư viện Hogwarts (kệ sách, sách điện tử)
const { HttpError } = require("./httpError");
const { mediaPath } = require("../domain/lessonExercise");

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

function requireText(value, max, message) {
  const text = clean(value, max);
  if (!text) throw new HttpError(400, message);
  return text;
}

/** Đường dẫn tệp đã tải lên hoặc liên kết http(s); để trống trả về null. */
function mediaField(value, label) {
  const raw = clean(value, 1000);
  if (!raw) return null;
  const path = mediaPath(raw);
  if (!path) throw new HttpError(400, `${label} không hợp lệ`);
  return path;
}

module.exports = { clean, requireText, mediaField };
