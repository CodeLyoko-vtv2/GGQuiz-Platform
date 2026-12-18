/**
 * Giới hạn kích thước thân JSON theo route (thuần).
 * Mặc định nhỏ (2 MB). Chỉ các route thật sự nhận dữ liệu lớn mới được nới:
 *  - AI (tệp đính kèm, ảnh, PDF mã hóa base64);
 *  - lưu bộ thẻ (ảnh thẻ dạng data URL, mỗi ảnh tối đa 2 MB) và bí kíp (ảnh / âm thanh trong câu hỏi);
 *  - nộp bài / thi thử / nhịp tim phòng thi (bản ghi âm câu nói).
 * Back-office (`/api/admin`, chỉ ADMIN) nhận mức vừa cho việc nhập sách hàng loạt.
 */
const MB = 1024 * 1024;
const DEFAULT_LIMIT = 2 * MB;
const ADMIN_LIMIT = 10 * MB;
const LARGE_LIMIT = 40 * MB;

const ID = "[^/]+";
const LARGE_ROUTES = [
  ["POST", /^\/api\/ai\/[^/]+\/?$/],
  ["POST", /^\/api\/studysets\/?$/],
  ["PUT", new RegExp(`^/api/studysets/${ID}/?$`)],
  ["POST", /^\/api\/exams\/?$/],
  ["PUT", new RegExp(`^/api/exams/${ID}/?$`)],
  ["POST", new RegExp(`^/api/exams/${ID}/practice/?$`)],
  ["POST", new RegExp(`^/api/live-exams/${ID}/(heartbeat|submit)/?$`)],
];

function bodyLimitFor(method, path, env = process.env) {
  const large = Number(env.JSON_LIMIT_LARGE_MB) > 0 ? Number(env.JSON_LIMIT_LARGE_MB) * MB : LARGE_LIMIT;
  const normal = Number(env.JSON_LIMIT_MB) > 0 ? Number(env.JSON_LIMIT_MB) * MB : DEFAULT_LIMIT;
  const verb = String(method || "").toUpperCase();
  if (LARGE_ROUTES.some(([m, pattern]) => m === verb && pattern.test(path))) return large;
  if (/^\/api\/admin(\/|$)/.test(path)) return Math.max(normal, ADMIN_LIMIT);
  return normal;
}

module.exports = { bodyLimitFor, DEFAULT_LIMIT, ADMIN_LIMIT, LARGE_LIMIT };
