// Lưu kệ sách và sách điện tử.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { READABLE_TEXTBOOK } = require("./visibility");

const TYPES = {
  bookshelf: {
    model: "bookshelfSave",
    key: "bookshelfId",
    exists: (id) => prisma.bookshelf.findFirst({ where: { id, isPublished: true }, select: { id: true } }),
    label: "Mã kệ sách",
    notFound: "Không tìm thấy kệ sách",
  },
  textbook: {
    model: "textbookSave",
    key: "textbookId",
    exists: (id) => prisma.textbook.findFirst({ where: { id, ...READABLE_TEXTBOOK }, select: { id: true } }),
    label: "Mã sách",
    notFound: "Không tìm thấy sách điện tử",
  },
};

/** Lưu hoặc bỏ lưu; trả về { isSaved, saveCount }. */
async function toggle(userId, type, rawId) {
  const { model, key, exists, label, notFound } = TYPES[type];
  const id = parseId(rawId, label);
  const where = { userId, [key]: id };
  // Học liệu đã bị ẩn thì vẫn bỏ lưu được, chỉ không lưu mới được
  const removed = await prisma[model].deleteMany({ where });
  if (!removed.count) {
    if (!(await exists(id))) throw new HttpError(404, notFound);
    await prisma[model].createMany({ data: [where], skipDuplicates: true });
  }
  return { isSaved: !removed.count, saveCount: await prisma[model].count({ where: { [key]: id } }) };
}

/** Thêm `isSaved` của người xem vào từng mục (khách thì luôn false). */
async function withSaved(viewerId, type, items) {
  const { model, key } = TYPES[type];
  const rows =
    viewerId && items.length
      ? await prisma[model].findMany({ where: { userId: viewerId, [key]: { in: items.map((item) => item.id) } } })
      : [];
  const saved = new Set(rows.map((row) => row[key]));
  return items.map((item) => ({ ...item, isSaved: saved.has(item.id) }));
}

module.exports = { toggle, withSaved };
