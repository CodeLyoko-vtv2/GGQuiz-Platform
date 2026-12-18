// Hành trang (thư mục) và lộ trình các chặng học liệu bên trong
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { IDENTITY_SELECT } = require("./users");
const progress = require("./progressService");
const stageCompletion = require("./stageCompletionService");
const { strategyOf } = require("../domain/stageCompletion");
const { recentViewIds } = require("./resourceEventService");
const {
  parseVisibility,
  canView,
  canSeeInFolder,
  visibleFolderItems,
  READABLE_TEXTBOOK,
  READABLE_SHELF,
  isHiddenFrom,
} = require("./visibility");
const {
  CONTENT_SOURCE,
  readBackpack,
  readPageRange,
  readStage,
  variantOf,
  applyOrder,
} = require("../domain/folderItem");

const STAGE_ORDER = [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }];

/** Lời giới thiệu hành trang; không gửi thì undefined (giữ nguyên). */
function readDescription(raw) {
  if (raw === undefined || raw === null) return undefined;
  return String(raw).replace(/\s+/g, " ").trim().slice(0, 500);
}

function formatFolder(folder, extra = {}) {
  return {
    id: folder.id,
    name: folder.name,
    description: folder.description || "",
    createdAt: folder.createdAt,
    updatedAt: folder.updatedAt,
    lastAccessedAt: folder.lastAccessedAt,
    userId: folder.userId,
    visibility: folder.visibility,
    backpack: folder.backpack,
    ...extra,
  };
}

/** Số chặng người xem thấy và đã hoàn thành của từng hành trang. */
async function summarize(folders, userId) {
  const visible = await visibleFolderItems(prisma, folders, userId);
  const itemIds = [...visible.values()].flatMap((items) => items.map((item) => item.id));
  const done = userId && itemIds.length ? await completedIds(itemIds, userId) : new Set();
  return new Map(
    [...visible].map(([folderId, items]) => [
      folderId,
      { itemCount: items.length, completedCount: items.filter((item) => done.has(item.id)).length },
    ])
  );
}

async function completedIds(itemIds, userId) {
  const rows = await prisma.folderItemProgress.findMany({
    where: { userId, itemId: { in: itemIds } },
    select: { itemId: true },
  });
  return new Set(rows.map((row) => row.itemId));
}

async function requireFolder(rawId) {
  const folder = await prisma.folder.findUnique({ where: { id: parseId(rawId, "ID hành trang") } });
  if (!folder) throw new HttpError(404, "Không tìm thấy hành trang");
  return folder;
}

async function requireOwnFolder(rawId, userId) {
  const folder = await requireFolder(rawId);
  if (folder.userId !== userId) throw new HttpError(403, "Bạn không có quyền chỉnh sửa hành trang này");
  return folder;
}

const touch = (folderId) => prisma.folder.update({ where: { id: folderId }, data: { updatedAt: new Date() } });

/* ---------- Hành trang ---------- */

async function listMine(userId) {
  const folders = await prisma.folder.findMany({
    where: { userId },
    include: { items: { select: { id: true, itemType: true, refId: true, variant: true } } },
    orderBy: { updatedAt: "desc" },
  });
  const [summary, saves] = await Promise.all([
    summarize(folders, userId),
    prisma.folderSave.findMany({ where: { userId, folderId: { in: folders.map((folder) => folder.id) } } }),
  ]);
  const saved = new Set(saves.map((row) => row.folderId));
  return folders.map((folder) => formatFolder(folder, { ...summary.get(folder.id), isSaved: saved.has(folder.id) }));
}

async function create(userId, body) {
  const name = String(body?.name || "").trim();
  if (!name) throw new HttpError(400, "Vui lòng nhập tên hành trang");
  const visibility = parseVisibility(body?.visibility);
  if (!visibility) throw new HttpError(400, "Vui lòng chọn quyền riêng tư cho hành trang");

  const folder = await prisma.folder.create({
    data: {
      name,
      description: readDescription(body?.description) ?? "",
      visibility,
      backpack: readBackpack(body?.backpack),
      userId,
      lastAccessedAt: new Date(),
    },
  });
  return formatFolder(folder, { itemCount: 0, completedCount: 0 });
}

async function update(userId, rawId, body) {
  const name = String(body?.name || "").trim();
  if (!name) throw new HttpError(400, "Vui lòng nhập tên hành trang");
  // Không gửi thì giữ nguyên quyền hiện tại
  const visibility = parseVisibility(body?.visibility);
  if (body?.visibility != null && !visibility) throw new HttpError(400, "Quyền riêng tư không hợp lệ");
  const backpack = readBackpack(body?.backpack);
  const description = readDescription(body?.description);

  const { id } = await requireOwnFolder(rawId, userId);
  const updated = await prisma.folder.update({
    where: { id },
    data: {
      name,
      ...(visibility ? { visibility } : {}),
      ...(backpack ? { backpack } : {}),
      ...(description !== undefined ? { description } : {}),
    },
    include: { items: { select: { id: true, itemType: true, refId: true, variant: true } } },
  });
  const summary = await summarize([updated], userId);
  return formatFolder(updated, summary.get(updated.id));
}

async function remove(userId, rawId) {
  const { id } = await requireOwnFolder(rawId, userId);
  await prisma.folder.delete({ where: { id } });
}

/* ---------- Lộ trình ---------- */

const WITH_AUTHOR = { select: IDENTITY_SELECT };
const published = (rows) => rows.map((row) => ({ ...row, visibility: "public" }));

// Cách đọc nội dung của từng nguồn: nhận `where` theo mã, trả về các bản ghi
const CONTENT_LOADERS = {
  studySet: (where) =>
    prisma.studySet.findMany({ where, include: { user: WITH_AUTHOR, _count: { select: { cards: true } } } }),
  exam: (where) =>
    prisma.exam.findMany({ where, include: { user: WITH_AUTHOR, _count: { select: { questions: true } } } }),
  textbook: async (where) => published(await prisma.textbook.findMany({ where: { ...where, ...READABLE_TEXTBOOK } })),
  bookshelf: async (where) =>
    published(
      await prisma.bookshelf.findMany({
        where: { ...where, ...READABLE_SHELF },
        include: { _count: { select: { books: { where: { isPublished: true } } } } },
      })
    ),
};

/** Nội dung của các chặng theo nguồn: { studySet, exam, textbook, bookshelf }, mỗi cái là Map<id, bản ghi>. */
async function loadContents(items) {
  const entries = await Promise.all(
    Object.entries(CONTENT_LOADERS).map(async ([source, query]) => {
      const ids = items.filter((item) => CONTENT_SOURCE[item.itemType] === source).map((item) => item.refId);
      const rows = ids.length ? await query({ id: { in: ids } }) : [];
      return [source, new Map(rows.map((row) => [row.id, row]))];
    })
  );
  return Object.fromEntries(entries);
}

const studySetStage = (set) => ({
  title: set.title,
  description: set.description,
  cardCount: set._count.cards,
  user: set.user,
  href: `/set/${set.id}`,
});

// Phần hiển thị riêng của từng loại chặng
const PRESENTERS = {
  STUDY_SET: studySetStage,
  SET_GAME: (set, item) => ({ ...studySetStage(set), gameId: item.variant }),
  EXAM: (exam) => ({
    title: exam.title,
    description: exam.description,
    questionCount: exam._count.questions,
    durationMinutes: exam.durationMinutes,
    user: exam.user,
    href: `/exams/${exam.id}`,
  }),
  BOOKSHELF: (shelf) => ({
    title: shelf.title,
    description: shelf.description,
    bookCount: shelf._count.books,
    href: `/curriculum/shelves/${shelf.id}`,
  }),
  TEXTBOOK: (book, item) => ({
    title: book.title,
    description: `${book.subtitle} · ${book.subject} · ${book.grade}`,
    totalPages: book.totalPages,
    pageFrom: item.pageFrom,
    pageTo: item.pageTo,
    href: `/curriculum/${book.id}/read`,
  }),
};

/**
 * Các chặng người xem được phép thấy, đúng thứ tự, kèm thông tin hiển thị, trạng thái hoàn thành, khóa tuần tự
 * (chặng sau chỉ mở khi mọi chặng trước đã xong) và điều kiện hoàn thành.
 */
async function presentStages(folder, viewerId) {
  const contents = await loadContents(folder.items);
  const shown = folder.items.filter((item) => {
    const content = contents[CONTENT_SOURCE[item.itemType]]?.get(item.refId);
    // Thư mục cũ có thể còn trỏ tới loại tài liệu đã gỡ hoặc đã xóa: bỏ qua
    return Boolean(content) && canSeeInFolder(content, folder, viewerId);
  });
  const { states } = await stageCompletion.statesFor(viewerId, shown);

  return shown.map((item) => {
    const content = contents[CONTENT_SOURCE[item.itemType]].get(item.refId);
    const state = states.get(item.id);
    return {
      id: item.id,
      itemType: item.itemType,
      refId: item.refId,
      createdAt: item.createdAt,
      position: item.position,
      completed: state.completed,
      locked: state.locked,
      requirement: strategyOf(item.itemType)?.requirement || "",
      visibility: content.visibility,
      ...PRESENTERS[item.itemType](content, item),
    };
  });
}

async function getDetail(rawId, viewerId) {
  const folder = await prisma.folder.findUnique({
    where: { id: parseId(rawId, "ID hành trang") },
    include: {
      items: { orderBy: STAGE_ORDER },
      user: { select: IDENTITY_SELECT },
    },
  });
  if (!folder) throw new HttpError(404, "Không tìm thấy hành trang");
  if (!canView(folder, viewerId)) throw new HttpError(403, "Bạn không có quyền truy cập hành trang này");

  const isOwner = folder.userId === viewerId;
  // Người khác ghé xem không làm xáo thứ tự "gần đây" trong danh sách của chủ
  if (isOwner) {
    await prisma.folder.update({ where: { id: folder.id }, data: { lastAccessedAt: new Date() } });
  }

  const [items, saveCount, save] = await Promise.all([
    presentStages(folder, viewerId),
    prisma.folderSave.count({ where: { folderId: folder.id } }),
    viewerId
      ? prisma.folderSave.findUnique({ where: { userId_folderId: { userId: viewerId, folderId: folder.id } } })
      : null,
  ]);
  return formatFolder(folder, {
    saveCount,
    isSaved: Boolean(save),
    itemCount: items.length,
    completedCount: items.filter((item) => item.completed).length,
    isOwner,
    owner: folder.user,
    items,
  });
}

const NO_RANGE = { pageFrom: null, pageTo: null };

// Kiểm tra từng loại học liệu có được phép trang bị không và trả về phạm vi trang (chỉ sách mới có)
const EQUIP_CHECKS = {
  STUDY_SET: async (userId, { refId }) => {
    const studySet = await prisma.studySet.findUnique({ where: { id: refId } });
    if (!studySet || !canView(studySet, userId)) throw new HttpError(404, "Không tìm thấy bộ thẻ");
    return NO_RANGE;
  },
  EXAM: async (userId, { refId }) => {
    const exam = await prisma.exam.findUnique({ where: { id: refId } });
    // Như bộ thẻ: bí kíp của người khác trang bị được khi họ cho xem; đề bị quản trị ẩn thì chỉ chủ đề
    if (!exam || !canView(exam, userId) || isHiddenFrom(exam, userId)) {
      throw new HttpError(404, "Không tìm thấy bí kíp");
    }
    return NO_RANGE;
  },
  BOOKSHELF: async (userId, { refId }) => {
    const shelf = await prisma.bookshelf.findFirst({ where: { id: refId, ...READABLE_SHELF }, select: { id: true } });
    if (!shelf) throw new HttpError(404, "Không tìm thấy kệ sách");
    return NO_RANGE;
  },
  TEXTBOOK: async (userId, { refId }, body) => {
    const book = await prisma.textbook.findFirst({ where: { id: refId, ...READABLE_TEXTBOOK } });
    if (!book) throw new HttpError(404, "Không tìm thấy sách");
    return readPageRange(body, book.totalPages);
  },
};
// Trò chơi mượn quyền xem của bộ thẻ
EQUIP_CHECKS.SET_GAME = EQUIP_CHECKS.STUDY_SET;

const checkContent = (userId, stage, body) => EQUIP_CHECKS[stage.itemType](userId, stage, body);

/** Trang bị một học liệu vào cuối lộ trình; đã có đúng chặng đó thì giữ nguyên. */
async function addItem(userId, rawFolderId, body) {
  const stage = readStage(body);
  const { id: folderId } = await requireOwnFolder(rawFolderId, userId);
  const range = await checkContent(userId, stage, body);
  const variant = variantOf({ ...stage, ...range });

  const item = await prisma.$transaction(async (tx) => {
    // Khóa dòng hành trang để trang bị song song không trùng thứ tự chặng
    await tx.$queryRaw`SELECT id FROM "Folder" WHERE id = ${folderId} FOR UPDATE`;
    const items = await tx.folderItem.findMany({ where: { folderId } });
    const position = items.reduce((max, entry) => Math.max(max, entry.position), 0) + 1;
    return tx.folderItem.upsert({
      where: {
        folderId_itemType_refId_variant: { folderId, itemType: stage.itemType, refId: stage.refId, variant },
      },
      update: {},
      create: { folderId, itemType: stage.itemType, refId: stage.refId, variant, ...range, position },
    });
  });
  await touch(folderId);
  return { item, reward: await progress.onBackpackEquipped(userId, folderId) };
}

/** Tháo theo mã chặng; không có mã thì tháo mọi chặng của một học liệu (cách gọi cũ). */
async function removeItem(userId, rawFolderId, { itemId, itemType, refId }) {
  const { id: folderId } = await requireOwnFolder(rawFolderId, userId);
  const where = itemId
    ? { id: parseId(itemId, "ID chặng"), folderId }
    : { folderId, ...readOldTarget(itemType, refId) };
  await prisma.folderItem.deleteMany({ where });
  await touch(folderId);
}

function readOldTarget(itemType, refId) {
  const type = String(itemType || "").trim().toUpperCase();
  const id = Number(refId);
  if (!Object.hasOwn(CONTENT_SOURCE, type) || !Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "Thiếu thông tin học liệu cần tháo");
  }
  return { itemType: type, refId: id };
}

async function reorderItems(userId, rawFolderId, rawIds) {
  if (!Array.isArray(rawIds) || !rawIds.every((id) => Number.isInteger(id) && id > 0)) {
    throw new HttpError(400, "Thứ tự chặng không hợp lệ");
  }
  const { id: folderId } = await requireOwnFolder(rawFolderId, userId);
  const current = await prisma.folderItem.findMany({
    where: { folderId },
    orderBy: STAGE_ORDER,
    select: { id: true },
  });
  const ordered = applyOrder(current.map((item) => item.id), rawIds);
  await prisma.$transaction(
    ordered.map((id, position) => prisma.folderItem.update({ where: { id }, data: { position: position + 1 } }))
  );
  await touch(folderId);
}

/**
 * Cách gọi cũ "đánh dấu hoàn thành": không còn tự đánh dấu được, nên chỉ xác thực như verify (bỏ đánh dấu bị từ chối).
 */
async function setProgress(userId, rawFolderId, rawItemId, completed) {
  if (!completed) throw new HttpError(400, "Không thể bỏ hoàn thành một chặng đã vượt qua");
  return stageCompletion.verify(userId, rawFolderId, rawItemId);
}

/* ---------- Lưu hành trang ---------- */

/** Lưu hoặc bỏ lưu một hành trang. Chủ tự lưu thì không tính vào mốc thưởng (SAVE_COUNTS). */
async function toggleSave(userId, rawId) {
  const folder = await requireFolder(rawId);
  const where = { userId_folderId: { userId, folderId: folder.id } };
  const existing = await prisma.folderSave.findUnique({ where });
  // Chủ chuyển sang riêng tư thì vẫn bỏ lưu được, chỉ không lưu mới được
  if (existing) {
    await prisma.folderSave.deleteMany({ where: { userId, folderId: folder.id } });
  } else {
    if (!canView(folder, userId)) throw new HttpError(403, "Bạn không có quyền truy cập hành trang này");
    await prisma.folderSave.upsert({ where, update: {}, create: { userId, folderId: folder.id } });
    await progress.onSaveCount(folder.userId, "folder");
  }
  const saveCount = await prisma.folderSave.count({ where: { folderId: folder.id } });
  return { isSaved: !existing, saveCount };
}

/** Hành trang của người khác đã lưu mà người này còn xem được, mới lưu trước. */
async function listSaved(userId) {
  const saves = await prisma.folderSave.findMany({
    // Hành trang của chính mình đã nằm ở danh sách riêng
    where: { userId, folder: { userId: { not: userId } } },
    orderBy: { createdAt: "desc" },
    include: {
      folder: {
        include: {
          user: { select: IDENTITY_SELECT },
          items: { select: { id: true, itemType: true, refId: true, variant: true } },
        },
      },
    },
  });
  const folders = saves.map((save) => save.folder).filter((folder) => canView(folder, userId));
  const summary = await summarize(folders, userId);
  return folders.map((folder) =>
    formatFolder(folder, { ...summary.get(folder.id), owner: folder.user, isSaved: true })
  );
}

async function listOwnExams(userId) {
  return prisma.exam.findMany({
    where: { userId },
    include: { user: { select: IDENTITY_SELECT } },
    orderBy: { createdAt: "desc" },
  });
}

/** Hành trang người xem đã mở (của mình và của người khác), mở gần nhất đứng trước. */
async function listRecent(userId) {
  const ids = await recentViewIds(userId, "folder");
  const rows = await prisma.folder.findMany({
    where: { id: { in: ids } },
    include: {
      user: { select: IDENTITY_SELECT },
      items: { select: { id: true, itemType: true, refId: true, variant: true } },
    },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  // Chủ đã chuyển sang riêng tư thì không còn thấy nữa
  const folders = ids.map((id) => byId.get(id)).filter((folder) => folder && canView(folder, userId));
  const [summary, saves] = await Promise.all([
    summarize(folders, userId),
    prisma.folderSave.findMany({ where: { userId, folderId: { in: folders.map((folder) => folder.id) } } }),
  ]);
  const saved = new Set(saves.map((row) => row.folderId));
  return folders.map((folder) =>
    formatFolder(folder, { ...summary.get(folder.id), owner: folder.user, isSaved: saved.has(folder.id) })
  );
}

module.exports = {
  listRecent,
  formatFolder,
  summarize,
  listMine,
  create,
  update,
  remove,
  getDetail,
  addItem,
  removeItem,
  reorderItems,
  setProgress,
  toggleSave,
  listSaved,
  listOwnExams,
};
