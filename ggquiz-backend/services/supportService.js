// Báo cáo vi phạm, phản hồi & góp ý: người dùng gửi, quản trị viên xử lý.
const prisma = require("./prisma");
const { LEARNER_WHERE } = require("../domain/roles");
const { HttpError, parseId } = require("./httpError");
const { IDENTITY_SELECT } = require("./users");
const { saveEvidence, removeEvidence, removeTempFiles } = require("./evidenceStore");
const { normalizeUsername } = require("../domain/usernameValidator");
const rules = require("../domain/support");

const PERSON = { ...IDENTITY_SELECT, email: true };

async function assertCanSend(userId, model, ownerField) {
  const sender = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
  if (!sender) throw new HttpError(401, "Không tìm thấy tài khoản");
  if (sender.status === "banned") throw new HttpError(403, "Tài khoản đã bị khóa");
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const sent = await model.count({ where: { [ownerField]: userId, createdAt: { gte: since } } });
  if (sent >= rules.HOURLY_LIMIT) {
    throw new HttpError(429, "Bạn đã gửi quá nhiều trong một giờ. Vui lòng thử lại sau.");
  }
}

/** Lưu ảnh rồi mới ghi bản ghi; ghi hỏng thì xóa ảnh vừa lưu. Tệp tạm luôn được dọn. */
async function withEvidence(files, write) {
  try {
    const evidence = await saveEvidence(files);
    try {
      return await write(evidence);
    } catch (error) {
      await removeEvidence(evidence);
      throw error;
    }
  } finally {
    await removeTempFiles(files);
  }
}

/** Gợi ý khi gõ "@username người bị báo cáo": khớp phần đầu, bỏ chính mình và tài khoản bị khóa. */
async function suggestUsers(viewerId, query) {
  const prefix = normalizeUsername(query);
  if (prefix.length < 2) return [];
  return prisma.user.findMany({
    where: { username: { startsWith: prefix }, id: { not: viewerId }, status: { not: "banned" }, ...LEARNER_WHERE },
    select: IDENTITY_SELECT,
    orderBy: { username: "asc" },
    take: 6,
  });
}

async function createReport(reporterId, body = {}, files = []) {
  return withEvidence(files, async (evidence) => {
    const data = rules.readReport(body);
    const username = normalizeUsername(body.username);
    const target = username
      ? await prisma.user.findUnique({ where: { username }, select: { id: true, username: true } })
      : null;
    if (!target) throw new HttpError(404, "Không tìm thấy người dùng có @username này", { field: "username" });
    if (target.id === reporterId) throw new HttpError(400, "Bạn không thể tự báo cáo chính mình", { field: "username" });
    await assertCanSend(reporterId, prisma.contentReport, "reporterId");

    const report = await prisma.contentReport.create({
      data: {
        reporterId,
        targetType: "user",
        targetId: target.id,
        reportedUsername: target.username,
        ...data,
        evidence,
      },
      select: { id: true },
    });
    return report;
  });
}

async function createFeedback(userId, body = {}, files = []) {
  return withEvidence(files, async (evidence) => {
    const data = rules.readFeedback(body);
    await assertCanSend(userId, prisma.feedback, "userId");
    return prisma.feedback.create({ data: { userId, ...data, evidence }, select: { id: true } });
  });
}

/* ---------- Quản trị ---------- */

function readPage(query) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(50, Math.max(5, Number(query.pageSize) || 10));
  const where = rules.SUPPORT_STATUSES.includes(query.status) ? { status: query.status } : {};
  return { page, pageSize, where };
}

/** Kèm thông tin đối tượng bị báo cáo: người dùng (hiện tại) hoặc bí kíp. */
async function withTargets(reports) {
  const idsOf = (type) => reports.filter((item) => item.targetType === type).map((item) => item.targetId);
  const [exams, users] = await Promise.all([
    prisma.exam.findMany({
      where: { id: { in: idsOf("exam") } },
      select: { id: true, title: true, hidden: true, userId: true },
    }),
    prisma.user.findMany({ where: { id: { in: idsOf("user") } }, select: { ...PERSON, status: true } }),
  ]);
  const byId = (list) => new Map(list.map((item) => [item.id, item]));
  const targets = { exam: byId(exams), user: byId(users) };
  return reports.map((item) => ({ ...item, target: targets[item.targetType]?.get(item.targetId) || null }));
}

async function listReports(query = {}) {
  const { page, pageSize, where } = readPage(query);
  const [total, reports] = await Promise.all([
    prisma.contentReport.count({ where }),
    prisma.contentReport.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { reporter: { select: PERSON } },
    }),
  ]);
  return { reports: await withTargets(reports), total, page, pageSize };
}

/** Hành động kèm theo một báo cáo: cảnh cáo, ẩn bí kíp hoặc khóa tài khoản người bị báo cáo. */
async function applyAction(action, report, adminId) {
  const exam =
    report.targetType === "exam"
      ? await prisma.exam.findUnique({ where: { id: report.targetId }, select: { id: true, userId: true, title: true } })
      : null;
  const userId = report.targetType === "user" ? report.targetId : exam?.userId;
  const gone = new HttpError(404, "Đối tượng bị báo cáo không còn tồn tại");

  if (action === "hide_exam") {
    if (!exam) throw gone;
    await prisma.exam.update({ where: { id: exam.id }, data: { hidden: true } });
    return;
  }
  const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } }) : null;
  if (!user) throw gone;
  if (action === "warn_user") {
    await prisma.appNotification.create({
      data: {
        userId: user.id,
        type: "warning",
        title: exam ? "Cảnh cáo nội dung" : "Cảnh cáo tài khoản",
        body: exam
          ? `Bí kíp "${exam.title}" đã bị báo cáo và đang được xem xét.`
          : "Tài khoản của bạn bị báo cáo vi phạm tiêu chuẩn cộng đồng. Hãy kiểm tra lại tên, ảnh đại diện và học liệu.",
        link: exam ? `/exams/${exam.id}` : "/profile",
      },
    });
  } else if (action === "ban_user") {
    if (user.id === adminId || user.role === "ADMIN") {
      throw new HttpError(400, "Không thể khóa tài khoản quản trị viên");
    }
    await prisma.user.update({ where: { id: user.id }, data: { status: "banned" } });
  }
}

const ACTIONS = ["hide_exam", "warn_user", "ban_user"];

async function updateReport(rawId, body = {}, adminId) {
  const id = parseId(rawId);
  const report = await prisma.contentReport.findUnique({ where: { id } });
  if (!report) throw new HttpError(404, "Không tìm thấy báo cáo");

  const action = String(body.action || "");
  if (action && !ACTIONS.includes(action)) throw new HttpError(400, "Hành động không hợp lệ");
  const status = body.status ? rules.readStatus(body.status) : action ? "resolved" : report.status;
  if (action) await applyAction(action, report, adminId);

  const next = await prisma.contentReport.update({
    where: { id },
    data: { status, action: action || report.action },
    include: { reporter: { select: PERSON } },
  });
  return (await withTargets([next]))[0];
}

async function listFeedback(query = {}) {
  const { page, pageSize, where } = readPage(query);
  if (rules.FEEDBACK_CATEGORIES.includes(query.category)) where.category = query.category;
  const [total, feedback] = await Promise.all([
    prisma.feedback.count({ where }),
    prisma.feedback.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: PERSON } },
    }),
  ]);
  return { feedback, total, page, pageSize };
}

async function updateFeedback(rawId, body = {}) {
  const id = parseId(rawId);
  const status = rules.readStatus(body.status);
  const current = await prisma.feedback.findUnique({ where: { id }, select: { id: true } });
  if (!current) throw new HttpError(404, "Không tìm thấy phản hồi");
  return prisma.feedback.update({ where: { id }, data: { status }, include: { user: { select: PERSON } } });
}

module.exports = {
  suggestUsers,
  createReport,
  createFeedback,
  listReports,
  updateReport,
  listFeedback,
  updateFeedback,
};
