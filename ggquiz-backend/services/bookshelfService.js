// Kệ sách của Hầm ngục cổ ngữ: mỗi kệ gom nhiều Sách (Textbook)
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { clean, requireText } = require("./fields");
const { withSaved } = require("./librarySaveService");
const { recentViewIds } = require("./resourceEventService");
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
  // Sách trong kệ và sách lẻ cùng cần trạng thái đã lưu: hỏi một lần cho tất cả
  const books = await withSaved(viewerId, "textbook", [...shelves.flatMap((shelf) => shelf.books), ...unshelved]);
  const byId = new Map(books.map((book) => [book.id, book]));
  const marked = (list) => list.map((book) => byId.get(book.id));
  return {
    shelves: await withSaved(
      viewerId,
      "bookshelf",
      shelves.map((shelf) => ({ ...presentShelf(shelf), books: marked(shelf.books), bookCount: shelf.books.length }))
    ),
    unshelved: marked(unshelved),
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

/** Kệ và sách người xem đã mở, mở gần nhất đứng trước. Học liệu đã bị ẩn thì không hiện. */
async function listRecent(viewerId) {
  const [shelfIds, bookIds] = await Promise.all([
    recentViewIds(viewerId, "bookshelf"),
    recentViewIds(viewerId, "textbook"),
  ]);
  const [shelves, books] = await Promise.all([
    prisma.bookshelf.findMany({
      where: { id: { in: shelfIds }, isPublished: true },
      include: { books: { where: { isPublished: true }, orderBy: { createdAt: "desc" } } },
    }),
    prisma.textbook.findMany({ where: { id: { in: bookIds }, ...READABLE_TEXTBOOK } }),
  ]);
  // findMany không giữ thứ tự của `in` nên xếp lại theo lần mở
  const inViewOrder = (ids, rows) => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  };
  const [savedShelves, savedBooks] = await Promise.all([
    withSaved(
      viewerId,
      "bookshelf",
      inViewOrder(shelfIds, shelves).map((shelf) => ({ ...presentShelf(shelf), bookCount: shelf.books.length }))
    ),
    withSaved(viewerId, "textbook", inViewOrder(bookIds, books)),
  ]);
  return { shelves: savedShelves, books: savedBooks };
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
  // Sách luôn thuộc một kệ, nên kệ còn sách thì phải chuyển sách đi trước
  const books = await prisma.textbook.count({ where: { bookshelfId: shelf.id } });
  if (books) {
    throw new HttpError(409, `Kệ còn ${books} cuốn sách. Hãy chuyển sách sang kệ khác trước khi xóa kệ.`);
  }
  await prisma.bookshelf.delete({ where: { id: shelf.id } });
}

module.exports = { listLibrary, listSaved, listRecent, listAll, create, update, move, remove, requireShelf };
