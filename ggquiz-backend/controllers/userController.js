const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const { countVisibleItems } = require("../services/visibility");
const userService = require("../services/userService");
const { sendError } = require("../services/httpError");
const { formatUser } = require("../domain/userProfile");

const prisma = new PrismaClient();

function rankFromXp(xp) {
  const tiers = [
    { id: "iron", name: "Sắt", min: 0, next: 100 },
    { id: "bronze", name: "Đồng", min: 100, next: 300 },
    { id: "silver", name: "Bạc", min: 300, next: 700 },
    { id: "gold", name: "Vàng", min: 700, next: 1500 },
    { id: "plat", name: "Bạch Kim", min: 1500, next: 3000 },
    { id: "diamond", name: "Kim Cương", min: 3000, next: 6000 },
    { id: "challenger", name: "Challenger", min: 6000, next: null },
  ];
  let current = tiers[0];
  tiers.forEach((tier) => {
    if (xp >= tier.min) current = tier;
  });
  const span = current.next ? current.next - current.min : 1;
  const progress = current.next ? Math.min(100, Math.round(((xp - current.min) / span) * 100)) : 100;
  return { ...current, xp, progress };
}

function buildBadges({ studySetCount, quizAttemptCount, examCount, averageAccuracy, xp }) {
  return [
    { id: "rookie", name: "Tân binh", hint: "Tạo tài khoản GGQuiz", earned: true },
    { id: "collector", name: "Nhà sưu tập", hint: "Tạo 3 bộ thẻ", earned: studySetCount >= 3 },
    { id: "examinee", name: "Thí sinh", hint: "Tạo hoặc làm 1 bí kíp", earned: examCount + quizAttemptCount >= 1 },
    { id: "sniper", name: "Xạ thủ", hint: "Độ chính xác ≥ 80%", earned: averageAccuracy >= 80 },
    { id: "elite", name: "Cao thủ", hint: "Đạt rank Vàng", earned: xp >= 700 },
  ];
}

exports.getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng" });
    const pending = await prisma.upgradeRequest.findFirst({
      where: { userId: user.id, status: "pending" },
      select: { id: true },
    });
    return res.json({ user: formatUser({ ...user, upgradePending: Boolean(pending) }) });
  } catch (error) {
    console.error("Get me error:", error);
    return res.status(500).json({ message: "Không thể tải hồ sơ" });
  }
};

exports.updateMe = async (req, res) => {
  try {
    const user = await userService.updateProfile(req.user.id, req.body);
    return res.json({ message: "Đã lưu hồ sơ", user });
  } catch (error) {
    return sendError(res, error, "Không thể lưu hồ sơ", "Update me error");
  }
};

/** GET /users/check-username?username= — ai cũng gọi được (trang đăng ký). */
exports.checkUsername = async (req, res) => {
  try {
    return res.json(await userService.checkUsername(req.query.username, req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể kiểm tra tên người dùng", "Check username error");
  }
};

/** GET /users/u/:username — hồ sơ công khai kèm học phần và đề thi. */
exports.getProfileByUsername = async (req, res) => {
  try {
    return res.json(await userService.getProfileByUsername(req.params.username, req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải hồ sơ người dùng", "Get profile by username error");
  }
};

exports.changePassword = async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Mật khẩu mới cần ít nhất 6 ký tự" });
    }
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng" });
    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(400).json({ message: "Mật khẩu hiện tại không đúng" });
    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });
    return res.json({ message: "Đã đổi mật khẩu" });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({ message: "Không thể đổi mật khẩu" });
  }
};

exports.deleteMe = async (req, res) => {
  try {
    const confirm = String(req.body.confirm || "").trim().toUpperCase();
    if (confirm !== "XOA" && confirm !== "XÓA") {
      return res.status(400).json({ message: "Gõ XÓA để xác nhận xóa tài khoản" });
    }
    await prisma.user.delete({ where: { id: req.user.id } });
    return res.json({ message: "Tài khoản đã được xóa" });
  } catch (error) {
    console.error("Delete me error:", error);
    return res.status(500).json({ message: "Không thể xóa tài khoản" });
  }
};

exports.sendFeedback = async (req, res) => {
  try {
    const message = String(req.body.message || "").trim();
    if (message.length < 8) {
      return res.status(400).json({ message: "Nội dung phản hồi cần ít nhất 8 ký tự" });
    }
    await prisma.feedback.create({
      data: { userId: req.user.id, message: message.slice(0, 2000) },
    });
    return res.status(201).json({ message: "Cảm ơn bạn đã gửi phản hồi" });
  } catch (error) {
    console.error("Feedback error:", error);
    return res.status(500).json({ message: "Không gửi được phản hồi" });
  }
};

exports.getUserStats = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Chưa đăng nhập" });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ message: "Không tìm thấy người dùng" });

    const [studySetCount, quizAttemptCount, examCount, quizAggregates] = await Promise.all([
      prisma.studySet.count({ where: { userId } }),
      prisma.quizResult.count({ where: { userId } }),
      prisma.exam.count({ where: { userId } }),
      prisma.quizResult.aggregate({
        where: { userId },
        _avg: { score: true, accuracy: true },
      }),
    ]);

    const averageScore =
      quizAggregates._avg.score != null ? Math.round(quizAggregates._avg.score * 10) / 10 : 0;
    const averageAccuracy =
      quizAggregates._avg.accuracy != null ? Math.round(quizAggregates._avg.accuracy * 10) / 10 : 0;
    const xp = studySetCount * 40 + quizAttemptCount * 25 + examCount * 50;
    const rank = rankFromXp(xp);

    return res.status(200).json({
      user: formatUser(user),
      stats: {
        studySetCount,
        quizAttemptCount,
        examCount,
        averageScore,
        averageAccuracy,
        xp,
        rank,
        badges: buildBadges({
          studySetCount,
          quizAttemptCount,
          examCount,
          averageAccuracy,
          xp,
        }),
      },
    });
  } catch (error) {
    console.error("Get user stats error:", error);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  }
};

// ───────────── Hồ sơ công khai theo id (liên kết cũ và thư mục) ─────────────

/** GET /users/:id — danh tính và ảnh đại diện (ai cũng xem được). */
exports.getPublicProfile = async (req, res) => {
  try {
    const { user } = await userService.findProfileById(req.params.id, req.user?.id);
    return res.json({ user });
  } catch (error) {
    return sendError(res, error, "Không thể tải hồ sơ người dùng", "Get public profile error");
  }
};

/** GET /users/:id/studysets — học phần công khai của người dùng; chính chủ thấy tất cả. */
exports.getProfileStudySets = async (req, res) => {
  try {
    const profile = await userService.findProfileById(req.params.id, req.user?.id);
    return res.json({ studySets: await userService.listProfileStudySets(profile) });
  } catch (error) {
    return sendError(res, error, "Không thể tải danh sách bộ thẻ", "Get profile study sets error");
  }
};

/** GET /users/:id/exams — đề thi công khai của người dùng; chính chủ thấy cả đề riêng tư. */
exports.getProfileExams = async (req, res) => {
  try {
    const profile = await userService.findProfileById(req.params.id, req.user?.id);
    return res.json({ exams: await userService.listProfileExams(profile) });
  } catch (error) {
    return sendError(res, error, "Không thể tải danh sách bí kíp", "Get profile exams error");
  }
};

/** GET /users/:id/folders — thư mục công khai của người dùng; chính chủ thấy tất cả. */
exports.getProfileFolders = async (req, res) => {
  try {
    const access = await userService.findProfileById(req.params.id, req.user?.id);

    const where = { userId: access.owner.id };
    if (!access.isOwner) where.visibility = "public";

    const folders = await prisma.folder.findMany({
      where,
      include: { items: { select: { itemType: true, refId: true, variant: true } } },
      orderBy: { updatedAt: "desc" },
    });
    const counts = await countVisibleItems(prisma, folders, req.user?.id);

    return res.json({
      folders: folders.map((folder) => ({
        id: folder.id,
        title: folder.name,
        backpack: folder.backpack,
        visibility: folder.visibility,
        updatedAt: folder.updatedAt,
        itemCount: counts.get(folder.id) || 0,
      })),
    });
  } catch (error) {
    return sendError(res, error, "Không thể tải danh sách hành trang", "Get profile folders error");
  }
};
