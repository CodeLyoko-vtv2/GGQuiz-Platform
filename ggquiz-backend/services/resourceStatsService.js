// Chỉ số phổ biến của từng học liệu. Bảng xếp hạng ở Đại sảnh và con số trên thẻ cùng đọc từ đây
// nên luôn khớp nhau; thứ tự ưu tiên giữa các chỉ số ở domain/popularity.js.
const prisma = require("./prisma");
const events = require("./resourceEventService");
const { listableWhere, listableExamWhere, visibleFolderItems, READABLE_TEXTBOOK } = require("./visibility");
const { dayKey, DEFAULT_TIME_ZONE } = require("../domain/time");

// Một lần hỏi không quá số thẻ của một trang danh sách dài
const MAX_IDS = 500;

const countMap = (rows, key) => new Map(rows.map((row) => [row[key], row._count]));
const grouped = async (model, key, ids, where = {}) =>
  ids.length
    ? countMap(await prisma[model].groupBy({ by: [key], where: { ...where, [key]: { in: ids } }, _count: true }), key)
    : new Map();

/** Ghép nhiều bảng đếm thành Map<id, { tên chỉ số: số }>. */
const combine = (ids, sources) =>
  new Map(
    ids.map((id) => [
      id,
      Object.fromEntries(Object.entries(sources).map(([name, counts]) => [name, counts.get(id) || 0])),
    ])
  );

const columnMap = (rows, column) => new Map(rows.map((row) => [row.id, column(row)]));
const select = (model, ids, fields) => (ids.length ? prisma[model].findMany({ where: { id: { in: ids } }, select: fields }) : []);

const METRICS = {
  async studyset(ids) {
    const [rows, completions, shares] = await Promise.all([
      select("studySet", ids, { id: true, viewCount: true, saveCount: true }),
      grouped("completion", "refId", ids, { kind: "SET" }),
      events.countBy("share", "studyset", ids),
    ]);
    return combine(ids, {
      completions,
      views: columnMap(rows, (row) => row.viewCount),
      saves: columnMap(rows, (row) => row.saveCount),
      shares,
    });
  },

  async exam(ids) {
    const [rows, views, shares] = await Promise.all([
      select("exam", ids, { id: true, attemptCount: true, downloadCount: true, saveCount: true }),
      // "Xem" của bí kíp: số người đã mở trang bí kíp
      grouped("examView", "examId", ids),
      events.countBy("share", "exam", ids),
    ]);
    return combine(ids, {
      attempts: columnMap(rows, (row) => row.attemptCount),
      downloads: columnMap(rows, (row) => row.downloadCount),
      views,
      saves: columnMap(rows, (row) => row.saveCount),
      shares,
    });
  },

  async bookshelf(ids) {
    const [rows, views, saves, shares] = await Promise.all([
      select("bookshelf", ids, { id: true, _count: { select: { books: { where: { isPublished: true } } } } }),
      events.countBy("view", "bookshelf", ids),
      grouped("bookshelfSave", "bookshelfId", ids),
      events.countBy("share", "bookshelf", ids),
    ]);
    return combine(ids, { books: columnMap(rows, (row) => row._count.books), views, saves, shares });
  },

  async textbook(ids) {
    const [finished, views, saves, shares] = await Promise.all([
      grouped("bookReadProgress", "textbookId", ids, { completedAt: { not: null } }),
      events.countBy("view", "textbook", ids),
      grouped("textbookSave", "textbookId", ids),
      events.countBy("share", "textbook", ids),
    ]);
    return combine(ids, { finished, views, saves, shares });
  },

  async folder(ids) {
    const [completions, views, saves, shares] = await Promise.all([
      grouped("completion", "refId", ids, { kind: "FOLDER" }),
      events.countBy("view", "folder", ids),
      grouped("folderSave", "folderId", ids),
      events.countBy("share", "folder", ids),
    ]);
    return combine(ids, { completions, views, saves, shares });
  },
};

// Người xem được thấy số liệu của học liệu nào: của mình, công khai hoặc mở được bằng đường liên kết
const notPrivate = (userId) =>
  userId ? { OR: [{ visibility: { not: "private" } }, { userId }] } : { visibility: { not: "private" } };

const VIEWABLE = {
  studyset: (userId) => ["studySet", { AND: [notPrivate(userId)] }],
  exam: (userId) => ["exam", { AND: [notPrivate(userId), { OR: [{ hidden: false }, { userId: userId || 0 }] }] }],
  folder: (userId) => ["folder", { AND: [notPrivate(userId)] }],
  bookshelf: () => ["bookshelf", { isPublished: true }],
  textbook: () => ["textbook", READABLE_TEXTBOOK],
};

const readIds = (raw) => [
  ...new Set(
    String(raw || "")
      .split(",")
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0)
  ),
].slice(0, MAX_IDS);

/** `query`: { studyset: "1,2", exam: "3", ... } → { studyset: { 1: {...} }, ... }. */
async function forViewer(query, viewerId) {
  const entries = await Promise.all(
    Object.keys(METRICS).map(async (type) => {
      const asked = readIds(query?.[type]);
      if (!asked.length) return null;
      const [model, where] = VIEWABLE[type](viewerId);
      const rows = await prisma[model].findMany({ where: { AND: [where, { id: { in: asked } }] }, select: { id: true } });
      const metrics = await METRICS[type](rows.map((row) => row.id));
      return [type, Object.fromEntries(metrics)];
    })
  );
  return Object.fromEntries(entries.filter(Boolean));
}

/* ---------- Ứng viên của bảng xếp hạng ---------- */

// Mọi học liệu công khai của một loại: [{ id, title }]
const CANDIDATES = {
  studyset: () =>
    prisma.studySet.findMany({
      where: { ...listableWhere(null), cards: { some: {} } },
      select: { id: true, title: true },
    }),
  exam: () => prisma.exam.findMany({ where: listableExamWhere(null), select: { id: true, title: true } }),
  bookshelf: () => prisma.bookshelf.findMany({ where: { isPublished: true }, select: { id: true, title: true } }),
  textbook: () => prisma.textbook.findMany({ where: READABLE_TEXTBOOK, select: { id: true, title: true } }),
  async folder() {
    const rows = await prisma.folder.findMany({
      where: listableWhere(null),
      include: { items: { select: { id: true, itemType: true, refId: true, variant: true } } },
    });
    // Hành trang mà người ngoài không thấy chặng nào thì không lên bảng
    const visible = await visibleFolderItems(prisma, rows, null);
    return rows.filter((row) => visible.get(row.id).length).map((row) => ({ id: row.id, title: row.name }));
  },
};

/* ---------- Thịnh hành: chỉ đếm hoạt động từ mốc `since` ---------- */

const eventsSince = async (kind, type, ids, since) => {
  if (!ids.length) return new Map();
  const rows = await prisma.resourceEvent.groupBy({
    by: ["refId"],
    // Ngày (giờ Việt Nam) chứ không phải createdAt: xem lại trong ngày làm createdAt dịch lên
    where: { kind, type, refId: { in: ids }, day: { gte: dayKey(since, DEFAULT_TIME_ZONE) } },
    _count: true,
  });
  return countMap(rows, "refId");
};

const TRENDING = {
  studyset: async (ids, since) => {
    const [completions, views, saves, shares] = await Promise.all([
      grouped("completion", "refId", ids, { kind: "SET", completedAt: { gte: since } }),
      grouped("studySetView", "studySetId", ids, { viewedAt: { gte: since } }),
      grouped("studySetSave", "studySetId", ids, { createdAt: { gte: since } }),
      eventsSince("share", "studyset", ids, since),
    ]);
    return combine(ids, { completions, views, saves, shares });
  },
  exam: async (ids, since) => {
    const [attempts, views, saves, shares] = await Promise.all([
      grouped("practiceScore", "examId", ids, { createdAt: { gte: since } }),
      grouped("examView", "examId", ids, { viewedAt: { gte: since } }),
      grouped("examSave", "examId", ids, { createdAt: { gte: since } }),
      eventsSince("share", "exam", ids, since),
    ]);
    return combine(ids, { attempts, views, saves, shares });
  },
  bookshelf: async (ids, since) => {
    const [views, saves, shares] = await Promise.all([
      eventsSince("view", "bookshelf", ids, since),
      grouped("bookshelfSave", "bookshelfId", ids, { createdAt: { gte: since } }),
      eventsSince("share", "bookshelf", ids, since),
    ]);
    return combine(ids, { views, saves, shares });
  },
  textbook: async (ids, since) => {
    const [finished, views, saves, shares] = await Promise.all([
      grouped("bookReadProgress", "textbookId", ids, { completedAt: { gte: since } }),
      eventsSince("view", "textbook", ids, since),
      grouped("textbookSave", "textbookId", ids, { createdAt: { gte: since } }),
      eventsSince("share", "textbook", ids, since),
    ]);
    return combine(ids, { finished, views, saves, shares });
  },
  folder: async (ids, since) => {
    const [completions, views, saves, shares] = await Promise.all([
      grouped("completion", "refId", ids, { kind: "FOLDER", completedAt: { gte: since } }),
      eventsSince("view", "folder", ids, since),
      grouped("folderSave", "folderId", ids, { createdAt: { gte: since } }),
      eventsSince("share", "folder", ids, since),
    ]);
    return combine(ids, { completions, views, saves, shares });
  },
};

/**
 * [{ id, title, metrics }] của mọi ứng viên, để domain/popularity.js xếp hạng. Có `since` thì là chỉ số
 * thịnh hành (chỉ hoạt động từ mốc đó).
 */
async function candidates(type, since = null) {
  const rows = await CANDIDATES[type]();
  const ids = rows.map((row) => row.id);
  const metrics = since ? await TRENDING[type](ids, since) : await METRICS[type](ids);
  return rows.map((row) => ({ id: row.id, title: row.title, metrics: metrics.get(row.id) }));
}

module.exports = { forViewer, candidates };
