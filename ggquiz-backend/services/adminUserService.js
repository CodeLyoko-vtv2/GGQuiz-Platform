// Người dùng nhìn từ khu vực quản trị: dạng trả về và hai thao tác hỗ trợ tài khoản chờ xác minh.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { IDENTITY_SELECT } = require("./users");
const { normalizeRole } = require("../domain/roles");
const { isPendingVerification, PENDING_VERIFICATION_WHERE } = require("../domain/accountState");

const ADMIN_USER_SELECT = {
  ...IDENTITY_SELECT,
  email: true,
  role: true,
  status: true,
  xp: true,
  ggCoin: true,
  createdAt: true,
  isVerified: true,
  verificationToken: true,
};

/** Token xác nhận không bao giờ rời máy chủ: chỉ trả cờ `emailPending`. */
function presentAdminUser({ isVerified, verificationToken, ...user }) {
  return {
    ...user,
    role: normalizeRole(user.role),
    emailPending: isPendingVerification({ isVerified, verificationToken }),
  };
}

/** Điều kiện lọc theo cột Trạng thái: "active" | "pending" | "banned". */
function statusWhere(status) {
  if (status === "banned") return { status: "banned" };
  if (status === "pending") return { status: "active", ...PENDING_VERIFICATION_WHERE };
  if (status === "active") return { status: "active", AND: [{ OR: [{ isVerified: true }, { verificationToken: null }] }] };
  return {};
}

/** Vì sao một thao tác dành cho tài khoản chờ xác minh không áp dụng được. */
async function explainNotPending(id) {
  const user = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!user) return new HttpError(404, "Không tìm thấy người dùng");
  return new HttpError(409, "Tài khoản này không ở trạng thái chờ xác minh. Hãy tải lại trang.");
}

async function verifyEmailManually(id) {
  // Một câu lệnh có điều kiện: người dùng vừa tự xác nhận thì thao tác này không làm gì
  const verified = await prisma.user.updateMany({
    where: { id, ...PENDING_VERIFICATION_WHERE },
    data: { isVerified: true, verificationToken: null },
  });
  if (!verified.count) throw await explainNotPending(id);
  await prisma.authCode.deleteMany({ where: { userId: id, purpose: "verify" } });
  return presentAdminUser(await prisma.user.findUnique({ where: { id }, select: ADMIN_USER_SELECT }));
}

/**
 * Xóa hẳn một đăng ký chưa hoàn tất để email và username dùng lại được. Chỉ tài khoản chờ xác minh
 * (chưa từng đăng nhập được) và không phải Quản trị viên; điều kiện nằm ngay trong câu lệnh xóa.
 */
async function deletePendingUser(id) {
  const deleted = await prisma.user.deleteMany({
    where: { id, ...PENDING_VERIFICATION_WHERE, role: { not: "ADMIN" } },
  });
  if (!deleted.count) throw await explainNotPending(id);
}

module.exports = { ADMIN_USER_SELECT, presentAdminUser, statusWhere, verifyEmailManually, deletePendingUser };
