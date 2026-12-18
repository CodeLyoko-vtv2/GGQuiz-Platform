// Luật truy cập khu vực quản trị. Thuần, không I/O (test/adminAccess.test.js).
const { ADMIN } = require("./roles");

/** Hạn phiên đăng nhập quản trị: "Ghi nhớ đăng nhập" giữ 7 ngày, không thì 12 giờ. */
const ADMIN_SESSION = { remember: "7d", short: "12h" };
const sessionLifetime = (remember) => (remember ? ADMIN_SESSION.remember : ADMIN_SESSION.short);

const isActiveAdmin = (user) => user?.role === ADMIN && (user.status || "active") === "active" && !user.deletionRequestedAt;

/**
 * Lý do không cho đổi quyền một Quản trị viên, hoặc "" nếu được.
 * `change`: { status?: "active"|"banned", role?: "ADMIN"|"STUDENT" }; `activeAdmins`: số Quản trị viên đang hoạt động.
 */
function adminChangeError({ actorId, target, change, activeAdmins }) {
  if (!target) return "Không tìm thấy tài khoản";
  const locking = change.status === "banned";
  const demoting = change.role && change.role !== ADMIN;
  if (target.id === actorId && (locking || demoting)) {
    return "Không thể tự khóa hoặc tự bỏ quyền quản trị của tài khoản đang đăng nhập";
  }
  if ((locking || demoting) && isActiveAdmin(target) && activeAdmins <= 1) {
    return "Phải còn ít nhất một Quản trị viên đang hoạt động";
  }
  return "";
}

/** Mật khẩu tạm cho Quản trị viên mới: 8–72 ký tự, có chữ và số. */
function temporaryPasswordError(password) {
  const value = String(password || "");
  if (value.length < 8) return "Mật khẩu tạm cần ít nhất 8 ký tự";
  if (Buffer.byteLength(value, "utf8") > 72) return "Mật khẩu quá dài (tối đa 72 ký tự)";
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) return "Mật khẩu tạm cần có cả chữ và số";
  return "";
}

module.exports = { ADMIN_SESSION, sessionLifetime, isActiveAdmin, adminChangeError, temporaryPasswordError };
