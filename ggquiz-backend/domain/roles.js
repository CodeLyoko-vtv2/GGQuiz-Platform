// Vai trò tài khoản. Chỉ còn hai: Quản trị viên (ADMIN) và Người dùng (STUDENT trong cơ sở dữ liệu).
// Giá trị TEACHER của dữ liệu cũ được coi là Người dùng: không vào được khu vực quản trị.
// Admin có bản nhãn tương ứng ở ggquiz-admin/src/domain/roles.js. Hàm thuần túy.

const ADMIN = "ADMIN";
const USER = "STUDENT";

/** Vai trò được vào khu vực quản trị. */
const STAFF_ROLES = [ADMIN];

/** Vai trò hiển thị của một giá trị đã lưu: ADMIN hoặc STUDENT. */
const normalizeRole = (role) => (role === ADMIN ? ADMIN : USER);

/** Đọc vai trò từ yêu cầu (ADMIN, STUDENT hoặc USER); giá trị khác trả null. */
function readRole(value) {
  const role = String(value || "").trim().toUpperCase();
  if (role === ADMIN) return ADMIN;
  if (role === USER || role === "USER") return USER;
  return null;
}

/** Điều kiện Prisma lọc theo vai trò hiển thị; Người dùng gồm cả TEACHER cũ. */
function roleWhere(value) {
  const role = readRole(value);
  if (role === ADMIN) return ADMIN;
  if (role === USER) return { not: ADMIN };
  return undefined;
}

/** Điều kiện Prisma cho các danh sách và thống kê người học: không có Quản trị viên. */
const LEARNER_WHERE = { role: { not: ADMIN } };

/** Hồ sơ Quản trị viên không mở công khai như hồ sơ người học; chỉ chính chủ xem được. */
const isHiddenProfile = (user, viewerId) => user?.role === ADMIN && Number(viewerId) !== user.id;

module.exports = { ADMIN, USER, STAFF_ROLES, LEARNER_WHERE, isHiddenProfile, normalizeRole, readRole, roleWhere };
