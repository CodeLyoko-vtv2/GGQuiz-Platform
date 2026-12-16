// Quy tắc quyền riêng tư dùng chung cho học phần và thư mục (đề thi cùng ba giá trị này):
//   public   — hiện ở danh sách/tìm kiếm chung và hồ sơ, ai cũng xem được
//   unlisted — không liệt kê ở đâu, ai có đường liên kết thì xem được
//   private  — chỉ người tạo
const { CONTENT_SOURCE, SET_GAMES } = require("../domain/folderItem");

const VISIBILITY_OPTIONS = new Set(["public", "private", "unlisted"]);

/** Giá trị hợp lệ, hoặc null khi thiếu/sai. */
function parseVisibility(raw) {
  const value = String(raw || "").trim().toLowerCase();
  return VISIBILITY_OPTIONS.has(value) ? value : null;
}

const isOwnedBy = (content, userId) => Boolean(userId) && content.userId === userId;

/** Người xem mở trực tiếp bằng đường liên kết có được không. */
function canView(content, userId) {
  return content.visibility !== "private" || isOwnedBy(content, userId);
}

/** Điều kiện Prisma cho danh sách chung/tìm kiếm: nội dung công khai và của chính người xem. */
function listableWhere(userId) {
  return userId ? { OR: [{ visibility: "public" }, { userId }] } : { visibility: "public" };
}

/** Đề thi bị quản trị ẩn: trong các danh sách chỉ còn chủ đề thấy. */
const isHiddenFrom = (exam, userId) => Boolean(exam.hidden) && !isOwnedBy(exam, userId);

/** Điều kiện cho danh sách đề thi chung: như listableWhere nhưng bỏ đề bị ẩn của người khác. */
function listableExamWhere(userId) {
  const shown = { visibility: "public", hidden: false };
  return userId ? { OR: [shown, { userId }] } : shown;
}

/**
 * Một tài liệu trong thư mục có hiện cho người xem không. Quyền của thư mục không mở khóa tài liệu:
 * người ngoài chỉ thấy tài liệu công khai, riêng thư mục "chỉ có liên kết" cho thấy cả tài liệu
 * "chỉ có liên kết" (không bao giờ để thư mục công khai làm lộ chúng ra danh sách chung).
 */
function canSeeInFolder(content, folder, userId) {
  if (isOwnedBy(content, userId)) return true;
  if (content.hidden) return false; // đề thi bị quản trị ẩn
  if (folder.userId === userId) return content.visibility !== "private";
  if (content.visibility === "unlisted") return folder.visibility === "unlisted";
  return content.visibility === "public";
}

// Sách chỉ hiện khi đã công bố và không nằm trên kệ đang ẩn, như ở Hầm ngục cổ ngữ
const READABLE_TEXTBOOK = {
  isPublished: true,
  OR: [{ bookshelfId: null }, { bookshelf: { isPublished: true } }],
};

// Kệ sách chỉ hiện khi đã công bố; cả kệ lẫn sách đều là nội dung chung của Hầm ngục cổ ngữ
const READABLE_SHELF = { isPublished: true };

/**
 * Các chặng người xem thấy được trong từng thư mục (để con số ngoài thẻ khớp với bên trong
 * và không làm lộ số tài liệu riêng tư). Mỗi thư mục cần kèm `items: { itemType, refId, variant }`.
 * Trả về Map<folderId, item[]>.
 */
async function visibleFolderItems(prisma, folders, userId) {
  const idsOf = (source) => [
    ...new Set(
      folders.flatMap((folder) =>
        folder.items.filter((item) => CONTENT_SOURCE[item.itemType] === source).map((item) => item.refId)
      )
    ),
  ];
  const load = async (source, query) => {
    const ids = idsOf(source);
    const rows = ids.length ? await query(ids) : [];
    return new Map(rows.map((row) => [row.id, row]));
  };
  const rights = { id: true, userId: true, visibility: true };

  // Sách và kệ không có chủ riêng: đã công bố là ai cũng thấy
  const published = (rows) => rows.map((row) => ({ ...row, visibility: "public" }));

  const [studySet, exam, textbook, bookshelf] = await Promise.all([
    load("studySet", (ids) => prisma.studySet.findMany({ where: { id: { in: ids } }, select: rights })),
    load("exam", (ids) =>
      prisma.exam.findMany({ where: { id: { in: ids } }, select: { ...rights, hidden: true } })
    ),
    load("textbook", async (ids) =>
      published(await prisma.textbook.findMany({ where: { id: { in: ids }, ...READABLE_TEXTBOOK }, select: { id: true } }))
    ),
    load("bookshelf", async (ids) =>
      published(await prisma.bookshelf.findMany({ where: { id: { in: ids }, ...READABLE_SHELF }, select: { id: true } }))
    ),
  ]);
  const bySource = { studySet, exam, textbook, bookshelf };

  return new Map(
    folders.map((folder) => [
      folder.id,
      folder.items.filter((item) => {
        if (item.itemType === "SET_GAME" && !SET_GAMES.has(item.variant)) return false;
        const content = bySource[CONTENT_SOURCE[item.itemType]]?.get(item.refId);
        return Boolean(content) && canSeeInFolder(content, folder, userId);
      }),
    ])
  );
}

/** Số chặng người xem thấy được trong từng thư mục: Map<folderId, số lượng>. */
async function countVisibleItems(prisma, folders, userId) {
  const visible = await visibleFolderItems(prisma, folders, userId);
  return new Map([...visible].map(([id, items]) => [id, items.length]));
}

module.exports = {
  parseVisibility,
  canView,
  listableWhere,
  listableExamWhere,
  isHiddenFrom,
  canSeeInFolder,
  countVisibleItems,
  visibleFolderItems,
  READABLE_TEXTBOOK,
  READABLE_SHELF,
};
