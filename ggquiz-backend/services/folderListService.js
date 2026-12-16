// Danh sách hành trang theo bộ lọc "Hiển thị" của trang Hành trang thám hiểm, cùng cách làm với
// examListService: một nơi quyết định mỗi bộ lọc gồm những gì.
const prisma = require("./prisma");
const { IDENTITY_SELECT } = require("./users");
const { canView } = require("./visibility");
const folders = require("./folderService");
const { readFilter, mergeFolders } = require("../domain/folderList");

const LIST_INCLUDE = {
  user: { select: IDENTITY_SELECT },
  items: { select: { id: true, itemType: true, refId: true, variant: true } },
};

/** Gắn tóm tắt chặng, người tạo và trạng thái đã lưu của người xem cho các hành trang đã chọn. */
async function present(rows, userId) {
  const [summary, saves] = await Promise.all([
    folders.summarize(rows, userId),
    prisma.folderSave.findMany({ where: { userId, folderId: { in: rows.map((folder) => folder.id) } } }),
  ]);
  const saved = new Set(saves.map((save) => save.folderId));
  return rows.map((folder) =>
    folders.formatFolder(folder, { ...summary.get(folder.id), owner: folder.user, isSaved: saved.has(folder.id) })
  );
}

const FINDERS = {
  created: async (userId) =>
    present(await prisma.folder.findMany({ where: { userId }, include: LIST_INCLUDE, orderBy: { updatedAt: "desc" } }), userId),

  all: async (userId) => {
    const [reachable, saves] = await Promise.all([
      prisma.folder.findMany({
        where: { OR: [{ userId }, { visibility: "public" }] },
        include: LIST_INCLUDE,
        orderBy: { updatedAt: "desc" },
      }),
      // Hành trang "chỉ có liên kết" của người khác mà mình đã lưu cũng thuộc về mình
      prisma.folderSave.findMany({
        where: { userId, folder: { userId: { not: userId }, visibility: { not: "public" } } },
        include: { folder: { include: LIST_INCLUDE } },
      }),
    ]);
    const merged = mergeFolders(reachable, saves.map((save) => save.folder), (folder) => canView(folder, userId));
    return present(merged, userId);
  },

  saved: (userId) => folders.listSaved(userId),
  recent: (userId) => folders.listRecent(userId),
};

/** { filter, folders }. Mỗi hành trang có `owner`, `isSaved`, `itemCount`, `completedCount`. */
async function list(rawFilter, userId) {
  const filter = readFilter(rawFilter);
  return { filter, folders: await FINDERS[filter](userId) };
}

module.exports = { list };
