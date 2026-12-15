// Lượt chia sẻ và lượt xem, dùng cho bảng xếp hạng và mục "Gần đây". Mỗi người, mỗi học liệu, mỗi ngày
// chỉ tính một lần để bấm liên tục không đẩy được thứ hạng; xem lại trong ngày chỉ đẩy giờ xem lên.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { canView, READABLE_TEXTBOOK } = require("./visibility");
const { dayKey, DEFAULT_TIME_ZONE } = require("../domain/time");

const find = (model, where, select) => prisma[model].findFirst({ where, select });
const owned = { userId: true, visibility: true };

// Mỗi loại: tìm học liệu người này mở được
const TARGETS = {
  studyset: (id) => find("studySet", { id }, owned),
  folder: (id) => find("folder", { id }, owned),
  exam: async (id) => {
    const exam = await find("exam", { id }, { ...owned, hidden: true });
    return exam?.hidden ? null : exam;
  },
  textbook: async (id) => (await find("textbook", { id, ...READABLE_TEXTBOOK }, { id: true })) && { visibility: "public" },
  bookshelf: async (id) => (await find("bookshelf", { id, isPublished: true }, { id: true })) && { visibility: "public" },
};

async function record(userId, kind, type, rawId) {
  if (!Object.hasOwn(TARGETS, type)) throw new HttpError(400, "Loại học liệu không hợp lệ");
  const refId = parseId(rawId, "Mã học liệu");
  const content = await TARGETS[type](refId);
  if (!content || !canView(content, userId)) throw new HttpError(404, "Không tìm thấy học liệu");
  const row = { kind, type, refId, userId, day: dayKey(new Date(), DEFAULT_TIME_ZONE) };
  if (kind !== "view") {
    await prisma.resourceEvent.createMany({ data: [row], skipDuplicates: true });
    return;
  }
  await prisma.resourceEvent.upsert({
    where: { kind_type_refId_userId_day: row },
    create: row,
    update: { createdAt: new Date() },
  });
}

/** Mã các học liệu một người đã mở, mở gần nhất đứng trước. */
async function recentViewIds(userId, type) {
  const rows = await prisma.resourceEvent.groupBy({
    by: ["refId"],
    where: { kind: "view", type, userId },
    _max: { createdAt: true },
    orderBy: { _max: { createdAt: "desc" } },
  });
  return rows.map((row) => row.refId);
}

/** Số lượt của từng học liệu: Map<refId, số lượt>. */
async function countBy(kind, type, ids) {
  const rows = ids.length
    ? await prisma.resourceEvent.groupBy({ by: ["refId"], where: { kind, type, refId: { in: ids } }, _count: true })
    : [];
  return new Map(rows.map((row) => [row.refId, row._count]));
}

module.exports = { record, countBy, recentViewIds };
