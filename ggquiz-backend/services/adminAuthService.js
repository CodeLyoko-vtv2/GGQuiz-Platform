// Đăng nhập, hồ sơ, mật khẩu và nhân sự của khu vực quản trị. Controller chỉ lo HTTP.
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { findUserByEmail, IDENTITY_SELECT } = require("./users");
const { suggestUsername } = require("./userService");
const { ensureAdminUser } = require("./adminAccount");
const passwordReset = require("./passwordResetService");
const activity = require("./adminActivityService");
const rules = require("../domain/usernameValidator");
const { ADMIN, STAFF_ROLES } = require("../domain/roles");
const { STARTER_SPECIES } = require("../domain/companions");
const { sessionLifetime, isActiveAdmin, adminChangeError, temporaryPasswordError } = require("../domain/adminAccess");

const RESET_PURPOSE = "admin_reset";
const isStaff = (user) => STAFF_ROLES.includes(user?.role);

function publicAdmin(user) {
  return {
    id: user.id,
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    role: user.role,
    selectedAgent: user.selectedAgent,
    rankTier: user.rankTier,
    status: user.status || "active",
    createdAt: user.createdAt,
  };
}

function signToken(user, remember) {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role, displayName: user.displayName, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: sessionLifetime(remember) }
  );
}

/** Chỉ Quản trị viên đang hoạt động vào được; tài khoản Người dùng bị từ chối dù đúng mật khẩu. */
async function login({ email: rawEmail, password, remember }, req) {
  await ensureAdminUser();
  const email = String(rawEmail || "").trim();
  if (!email || !password) throw new HttpError(400, "Vui lòng nhập email và mật khẩu");

  const user = await findUserByEmail(prisma, email);
  const valid = user ? await bcrypt.compare(String(password), user.password) : false;
  if (!valid) throw new HttpError(401, "Email hoặc mật khẩu không đúng");
  if (user.status === "banned") throw new HttpError(403, "Tài khoản đã bị khóa");
  if (!isStaff(user)) throw new HttpError(403, "Tài khoản này không có quyền vào khu vực quản trị");
  if (user.deletionRequestedAt) throw new HttpError(403, "Tài khoản đang chờ xóa nên không vào được khu vực quản trị");

  await activity.recordEvent(user.id, "login", req);
  return { message: "Đăng nhập quản trị thành công", token: signToken(user, Boolean(remember)), user: publicAdmin(user) };
}

/** Quên mật khẩu: chỉ gửi mã cho Quản trị viên; chưa có SMTP thì in mã ra console máy chủ. */
const requestReset = (email) =>
  passwordReset.requestReset({ email: String(email || "").trim(), purpose: RESET_PURPOSE, eligible: isStaff, consoleFallback: true });

async function resetPassword({ email, code, password }, req) {
  const user = await passwordReset.resetWithCode({
    email: String(email || "").trim(),
    code: String(code || "").trim(),
    password: String(password || ""),
    purpose: RESET_PURPOSE,
    eligible: isStaff,
  });
  await activity.recordEvent(user.id, "passwordReset", req);
  return { message: "Đã đặt mật khẩu mới. Hãy đăng nhập lại.", email: user.email };
}

async function updateProfile(admin, body = {}) {
  const displayName = rules.normalizeDisplayName(body.displayName);
  const invalid = rules.displayNameError(displayName);
  if (invalid) throw new HttpError(400, invalid, { field: "displayName" });
  if (displayName === admin.displayName) return { user: publicAdmin(admin) };
  const user = await prisma.user.update({
    where: { id: admin.id },
    data: { displayName, displayNameUpdatedAt: new Date() },
  });
  return { message: "Đã cập nhật hồ sơ", user: publicAdmin(user) };
}

async function changePassword(admin, { currentPassword, newPassword }, req) {
  const next = String(newPassword || "");
  const invalid = passwordReset.passwordError(next);
  if (invalid) throw new HttpError(400, invalid, { field: "newPassword" });
  if (!(await bcrypt.compare(String(currentPassword || ""), admin.password))) {
    throw new HttpError(400, "Mật khẩu hiện tại không đúng", { field: "currentPassword" });
  }
  if (await bcrypt.compare(next, admin.password)) {
    throw new HttpError(400, "Mật khẩu mới phải khác mật khẩu hiện tại", { field: "newPassword" });
  }
  await prisma.user.update({ where: { id: admin.id }, data: { password: await bcrypt.hash(next, 10) } });
  await activity.recordEvent(admin.id, "passwordChange", req);
  return { message: "Đã đổi mật khẩu" };
}

const ADMIN_LIST_SELECT = { ...IDENTITY_SELECT, email: true, role: true, status: true, createdAt: true, deletionRequestedAt: true };

async function listAdmins() {
  const admins = await prisma.user.findMany({
    where: { role: ADMIN },
    orderBy: { createdAt: "asc" },
    select: ADMIN_LIST_SELECT,
  });
  const lastSeen = await prisma.adminActivity.groupBy({
    by: ["adminId"],
    where: { adminId: { in: admins.map((admin) => admin.id) }, action: "auth.login" },
    _max: { createdAt: true },
  });
  const seen = new Map(lastSeen.map((row) => [row.adminId, row._max.createdAt]));
  return {
    admins: admins.map(({ deletionRequestedAt, ...admin }) => ({
      ...admin,
      status: deletionRequestedAt ? "deleting" : admin.status || "active",
      lastLoginAt: seen.get(admin.id)?.toISOString() || null,
    })),
  };
}

/** Tạo tài khoản Quản trị viên mới (đã xác nhận email). Email đã có tài khoản thì cấp quyền ở trang Người dùng. */
async function createAdmin(body = {}) {
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || email.length > 254) {
    throw new HttpError(400, "Email không hợp lệ", { field: "email" });
  }
  const displayName = rules.normalizeDisplayName(body.displayName);
  const nameError = rules.displayNameError(displayName);
  if (nameError) throw new HttpError(400, nameError, { field: "displayName" });
  const passwordError = temporaryPasswordError(body.password);
  if (passwordError) throw new HttpError(400, passwordError, { field: "password" });

  const existing = await findUserByEmail(prisma, email);
  if (existing) {
    throw new HttpError(
      409,
      isStaff(existing)
        ? "Email này đã là Quản trị viên"
        : "Email này đã có tài khoản Người dùng. Hãy cấp quyền Quản trị viên cho tài khoản đó ở trang Người dùng.",
      { field: "email", existingUserId: existing.id }
    );
  }
  const user = await prisma.user.create({
    data: {
      displayName,
      username: await suggestUsername(displayName, email.split("@")[0]),
      email,
      password: await bcrypt.hash(String(body.password), 10),
      role: ADMIN,
      status: "active",
      isVerified: true,
      companions: { create: { species: STARTER_SPECIES, isActive: true } },
    },
    select: ADMIN_LIST_SELECT,
  });
  const { deletionRequestedAt, ...admin } = user;
  return { message: "Đã tạo tài khoản Quản trị viên", admin: { ...admin, lastLoginAt: null } };
}

/** Khóa / mở khóa hoặc thu hồi quyền của một Quản trị viên; luôn còn ít nhất một người hoạt động. */
async function updateAdmin(actor, id, body = {}) {
  const change = {};
  if (["active", "banned"].includes(body.status)) change.status = body.status;
  if (body.revoke === true) change.role = "STUDENT";
  if (!Object.keys(change).length) throw new HttpError(400, "Không có thay đổi hợp lệ");

  return prisma.$transaction(async (tx) => {
    // Khóa các dòng Quản trị viên để hai người cùng thao tác không khóa nhau cùng lúc
    await tx.$queryRaw`SELECT id FROM "User" WHERE role = ${ADMIN} FOR UPDATE`;
    const target = await tx.user.findUnique({ where: { id } });
    if (!target || !isStaff(target)) throw new HttpError(404, "Không tìm thấy Quản trị viên");
    const activeAdmins = (await tx.user.findMany({ where: { role: ADMIN }, select: { role: true, status: true, deletionRequestedAt: true } }))
      .filter(isActiveAdmin).length;
    const problem = adminChangeError({ actorId: actor.id, target, change, activeAdmins });
    if (problem) throw new HttpError(400, problem);
    const user = await tx.user.update({ where: { id }, data: change, select: ADMIN_LIST_SELECT });
    const { deletionRequestedAt, ...admin } = user;
    return {
      message: change.role ? "Đã thu hồi quyền Quản trị viên" : change.status === "banned" ? "Đã khóa quyền truy cập" : "Đã mở khóa quyền truy cập",
      admin,
    };
  });
}

/** Số Quản trị viên đang hoạt động, để trang Người dùng không hạ quyền người cuối cùng. */
async function countActiveAdmins(client = prisma) {
  const admins = await client.user.findMany({ where: { role: ADMIN }, select: { role: true, status: true, deletionRequestedAt: true } });
  return admins.filter(isActiveAdmin).length;
}

module.exports = {
  publicAdmin,
  login,
  requestReset,
  resetPassword,
  updateProfile,
  changePassword,
  listAdmins,
  createAdmin,
  updateAdmin,
  countActiveAdmins,
};
