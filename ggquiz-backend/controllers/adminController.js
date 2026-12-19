const { PrismaClient } = require("@prisma/client");
const { LEARNER_WHERE } = require("../domain/roles");
const adminAuth = require("../services/adminAuthService");
const activity = require("../services/adminActivityService");
const { adminChangeError } = require("../domain/adminAccess");
const adminStats = require("../services/adminStatsService");
const adminUsers = require("../services/adminUserService");
const { readRole, roleWhere } = require("../domain/roles");

const prisma = new PrismaClient();

const { sendError, parseId } = require("../services/httpError");

// Đăng nhập, hồ sơ, mật khẩu, nhân sự quản trị và nhật ký: luật nằm ở services/adminAuthService.js
const handle = (work, fallback, label) => async (req, res) => {
  try {
    return res.json(await work(req));
  } catch (error) {
    return sendError(res, error, fallback, label);
  }
};

exports.login = handle((req) => adminAuth.login(req.body || {}, req), "Không thể đăng nhập quản trị", "Admin login error");
exports.forgotPassword = handle((req) => adminAuth.requestReset(req.body?.email), "Không thể gửi mã xác nhận", "Admin forgot password error");
exports.resetPassword = handle((req) => adminAuth.resetPassword(req.body || {}, req), "Không thể đặt lại mật khẩu", "Admin reset password error");
exports.me = async (req, res) => res.json({ user: adminAuth.publicAdmin(req.admin) });
exports.updateMe = handle((req) => adminAuth.updateProfile(req.admin, req.body), "Không thể cập nhật hồ sơ", "Admin update profile error");
exports.changePassword = handle((req) => adminAuth.changePassword(req.admin, req.body || {}, req), "Không thể đổi mật khẩu", "Admin change password error");
exports.listAdmins = handle(() => adminAuth.listAdmins(), "Không thể tải danh sách Quản trị viên", "Admin list admins error");
exports.createAdmin = handle((req) => adminAuth.createAdmin(req.body), "Không thể tạo Quản trị viên", "Admin create admin error");
exports.updateAdmin = handle(
  (req) => adminAuth.updateAdmin(req.admin, parseId(req.params.id), req.body),
  "Không thể cập nhật Quản trị viên",
  "Admin update admin error"
);
exports.activity = handle((req) => activity.list(req.admin.id, req.query), "Không thể tải nhật ký hoạt động", "Admin activity error");

exports.stats = async (req, res) => {
  try {
    return res.json(await adminStats.dashboard(req.timeZone));
  } catch (error) {
    console.error("Admin stats error:", error);
    return res.status(500).json({ message: "Không thể tải thống kê" });
  }
};

exports.listUsers = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 10));
    const q = String(req.query.q || "").trim();
    const role = String(req.query.role || "").trim().toUpperCase();
    const status = String(req.query.status || "").trim().toLowerCase();

    const where = {};
    if (q) {
      where.OR = [
        { displayName: { contains: q, mode: "insensitive" } },
        { username: { contains: q.replace(/^@/, ""), mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }
    const roleFilter = roleWhere(role);
    // Danh sách người học không kèm Quản trị viên (họ ở trang Quản trị viên); vẫn lọc riêng được role=ADMIN
    where.role = roleFilter ?? LEARNER_WHERE.role;
    Object.assign(where, adminUsers.statusWhere(status));

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: adminUsers.ADMIN_USER_SELECT,
      }),
    ]);

    return res.json({
      users: users.map(adminUsers.presentAdminUser),
      total,
      page,
      pageSize,
    });
  } catch (error) {
    console.error("Admin list users error:", error);
    return res.status(500).json({ message: "Không thể tải danh sách người dùng" });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID không hợp lệ" });
    }
    if (id === req.admin.id && req.body.status === "banned") {
      return res.status(400).json({ message: "Không thể khóa chính tài khoản đang đăng nhập" });
    }

    const data = {};
    const role = readRole(req.body.role);
    if (role) {
      if (id === req.admin.id && role !== "ADMIN") {
        return res.status(400).json({ message: "Không thể tự bỏ quyền quản trị của tài khoản đang đăng nhập" });
      }
      data.role = role;
    }
    if (["active", "banned"].includes(req.body.status)) data.status = req.body.status;
    if (!Object.keys(data).length) {
      return res.status(400).json({ message: "Không có thay đổi hợp lệ" });
    }
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return res.status(404).json({ message: "Không tìm thấy người dùng" });
    const problem = adminChangeError({
      actorId: req.admin.id,
      target,
      change: data,
      activeAdmins: await adminAuth.countActiveAdmins(),
    });
    if (problem) return res.status(400).json({ message: problem });

    const user = await prisma.user.update({
      where: { id },
      data,
      select: adminUsers.ADMIN_USER_SELECT,
    });
    return res.json({ user: adminUsers.presentAdminUser(user) });
  } catch (error) {
    console.error("Admin update user error:", error);
    return res.status(500).json({ message: "Không thể cập nhật người dùng" });
  }
};

exports.verifyUserEmail = async (req, res) => {
  try {
    return res.json({ user: await adminUsers.verifyEmailManually(parseId(req.params.id)) });
  } catch (error) {
    return sendError(res, error, "Không thể xác minh tài khoản", "Admin verify user email error");
  }
};

exports.deleteUnverifiedUser = async (req, res) => {
  try {
    await adminUsers.deletePendingUser(parseId(req.params.id));
    return res.json({ message: "Đã xóa tài khoản chưa xác minh" });
  } catch (error) {
    return sendError(res, error, "Không thể xóa tài khoản", "Admin delete unverified user error");
  }
};
