// Kệ sách của Thư viện Hogwarts: mỗi kệ gom nhiều Sách điện tử (Textbook)
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { clean, requireText } = require("./fields");
const { withSaved } = require("./librarySaveService");
const { READABLE_TEXTBOOK } = require("./visibility");

const BY_ORDER = [{ order: "asc" }, { id: "asc" }];

// partial = true khi sửa: chỉ đụng tới trường có gửi lên
function shelfData(body = {}, { partial = false } = {}) {
  const data = {};
  const has = (key) => body[key] !== undefined;
  if (!partial || has("title")) data.title = requireText(body.title, 120, "Vui lòng nhập tên kệ");
  if (has("description")) data.description = clean(body.description, 500);
  if (has("isPublished")) data.isPublished = Boolean(body.isPublished);
  return data;
}

// Cột thumbnailUrl vẫn còn trong database (khỏi phải db push) nhưng không nhận vào, không trả ra
const presentShelf = ({ thumbnailUrl: _unused, ...shelf }) => shelf;
const formatShelf = ({ _count, ...shelf }) => ({ ...presentShelf(shelf), bookCount: _count.books });

async function requireShelf(rawId) {
  const shelf = await prisma.bookshelf.findUnique({ where: { id: parseId(rawId, "Mã kệ sách") } });
  if (!shelf) throw new HttpError(404, "Không tìm thấy kệ sách");
  return shelf;
}

/* ---------- Người học ---------- */

/**
 * Kệ đã công bố kèm sách đã công bố bên trong. `unshelved` là sách đã công bố chưa xếp kệ nào;
 * sách nằm trên kệ đang ẩn thì ẩn theo kệ.
 */
async function listLibrary(viewerId) {
  const [shelves, unshelved] = await Promise.all([
    prisma.bookshelf.findMany({
      where: { isPublished: true },
      orderBy: BY_ORDER,
      include: { books: { where: { isPublished: true }, orderBy: { createdAt: "desc" } } },
    }),
    prisma.textbook.findMany({
      where: { isPublished: true, bookshelfId: null },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return {
    shelves: await withSaved(
      viewerId,
      "bookshelf",
      shelves.map((shelf) => ({ ...presentShelf(shelf), bookCount: shelf.books.length }))
    ),
    unshelved,
  };
}

/** Kệ và sách người xem đã lưu, mới lưu đứng trước. Học liệu đã bị ẩn thì không hiện. */
async function listSaved(viewerId) {
  const newest = [{ createdAt: "desc" }, { id: "desc" }];
  const [shelfSaves, bookSaves] = await Promise.all([
    prisma.bookshelfSave.findMany({
      where: { userId: viewerId, bookshelf: { isPublished: true } },
      orderBy: newest,
      include: {
        bookshelf: { include: { books: { where: { isPublished: true }, orderBy: { createdAt: "desc" } } } },
      },
    }),
    prisma.textbookSave.findMany({
      where: { userId: viewerId, textbook: READABLE_TEXTBOOK },
      orderBy: newest,
      include: { textbook: true },
    }),
  ]);
  return {
    shelves: shelfSaves.map(({ bookshelf }) => ({
      ...presentShelf(bookshelf),
      bookCount: bookshelf.books.length,
      isSaved: true,
    })),
    books: bookSaves.map(({ textbook }) => ({ ...textbook, isSaved: true })),
  };
}

/* ---------- Biên soạn ---------- */

async function listAll() {
  const shelves = await prisma.bookshelf.findMany({
    orderBy: BY_ORDER,
    include: { _count: { select: { books: true } } },
  });
  return shelves.map(formatShelf);
}

async function create(body) {
  const data = shelfData(body);
  const last = await prisma.bookshelf.aggregate({ _max: { order: true } });
  const shelf = await prisma.bookshelf.create({ data: { ...data, order: (last._max.order ?? -1) + 1 } });
  return presentShelf(shelf);
}

async function update(shelfId, body) {
  const shelf = await requireShelf(shelfId);
  const updated = await prisma.bookshelf.update({ where: { id: shelf.id }, data: shelfData(body, { partial: true }) });
  return presentShelf(updated);
}

/** Đổi chỗ kệ với kệ đứng ngay trên hoặc dưới. */
async function move(shelfId, direction) {
  if (direction !== "up" && direction !== "down") {
    throw new HttpError(400, "Hướng di chuyển không hợp lệ");
  }
  const shelf = await requireShelf(shelfId);
  const ids = (await prisma.bookshelf.findMany({ orderBy: BY_ORDER, select: { id: true } })).map((row) => row.id);
  const from = ids.indexOf(shelf.id);
  const to = from + (direction === "up" ? -1 : 1);
  if (to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await prisma.$transaction(ids.map((id, order) => prisma.bookshelf.update({ where: { id }, data: { order } })));
}

/** Sách trên kệ không bị xóa theo, chỉ rời khỏi kệ (onDelete: SetNull). */
async function remove(shelfId) {
  const shelf = await requireShelf(shelfId);
  await prisma.bookshelf.delete({ where: { id: shelf.id } });
}

module.exports = { listLibrary, listSaved, listAll, create, update, move, remove, requireShelf };
