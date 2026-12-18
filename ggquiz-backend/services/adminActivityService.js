// Nhật ký hoạt động của Quản trị viên: ghi lại (không bao giờ làm hỏng thao tác chính) và đọc theo trang.
const prisma = require("./prisma");
const { IDENTITY_SELECT } = require("./users");
const { ACTION_GROUPS, describeEvent, groupOf } = require("../domain/adminActivity");

const clientIp = (req) => String(req?.ip || req?.socket?.remoteAddress || "").slice(0, 64);

/** Lưu một dòng nhật ký; lỗi chỉ in ra console để thao tác của người quản trị vẫn thành công. */
async function record(adminId, entry, req) {
  if (!adminId || !entry) return;
  try {
    await prisma.adminActivity.create({
      data: {
        adminId,
        action: entry.action,
        summary: entry.summary.slice(0, 300),
        targetType: entry.targetType || "",
        targetId: entry.targetId || "",
        method: req?.method || "",
        path: String(req?.originalUrl || "").split("?")[0].slice(0, 200),
        ip: clientIp(req),
      },
    });
  } catch (error) {
    console.error("Admin activity log error:", error.code || error.message);
  }
}

const recordEvent = (adminId, name, req, targetId = adminId) => record(adminId, describeEvent(name, targetId), req);

/**
 * Trang nhật ký, mới nhất trước. `scope`: "mine" (mặc định) hoặc "all";
 * `group`: tiền tố mã thao tác (auth, user, textbook...), rỗng = tất cả.
 */
async function list(viewerId, query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(100, Math.max(10, Number(query.pageSize) || 20));
  const where = {};
  if (query.scope !== "all") where.adminId = viewerId;
  const group = String(query.group || "").trim();
  if (group && ACTION_GROUPS[group]) {
    // Sách gồm cả Unit, tiểu mục, bài tập
    const prefixes = Object.keys(ACTION_GROUPS).filter((key) => ACTION_GROUPS[key] === ACTION_GROUPS[group]);
    where.OR = prefixes.map((prefix) => ({ action: { startsWith: `${prefix}.` } }));
  }
  const [total, rows] = await Promise.all([
    prisma.adminActivity.count({ where }),
    prisma.adminActivity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { admin: { select: { ...IDENTITY_SELECT, email: true } } },
    }),
  ]);
  return {
    total,
    page,
    pageSize,
    groups: [...new Set(Object.values(ACTION_GROUPS))],
    items: rows.map((row) => ({
      id: row.id,
      action: row.action,
      group: ACTION_GROUPS[groupOf(row.action)] || "",
      summary: row.summary,
      targetType: row.targetType,
      targetId: row.targetId,
      method: row.method,
      path: row.path,
      ip: row.ip,
      createdAt: row.createdAt.toISOString(),
      admin: row.admin,
    })),
  };
}

module.exports = { record, recordEvent, list };
