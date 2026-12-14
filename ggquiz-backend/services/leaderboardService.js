// Đại sảnh huyền thoại: bảng người học và các bảng học liệu được yêu thích.
const prisma = require("./prisma");
const cards = require("./resourceCards");
const events = require("./resourceEventService");
const achievements = require("./achievementService");
const ranking = require("./playerRankService");
const usernames = require("../domain/usernameValidator");
const { visibleFolderItems, READABLE_TEXTBOOK } = require("./visibility");
const { rankResources } = require("../domain/popularity");

const PLAYER_LIMIT = 50;
// Số người lấy thêm ở mỗi phía của người được tìm
const SEARCH_RADIUS = 10;
const RESOURCE_LIMIT = 10;

/** Gắn thành tựu nổi bật cho các dòng của bảng. */
async function decorate(players) {
  const featured = await achievements.featuredFor(players.map((user) => user.id));
  return players.map((user) => ({ ...user, achievement: featured.get(user.id) || null }));
}

/** 50 người đứng đầu, tổng số người chơi và vị trí của người xem nếu ở ngoài bảng. */
async function players(viewerId) {
  const [top, total] = await Promise.all([ranking.playersFrom(1, PLAYER_LIMIT), ranking.totalPlayers()]);
  const me =
    viewerId && !top.some((user) => user.id === viewerId) ? await ranking.findPlayer({ id: viewerId }) : null;
  const [decorated, mine] = await Promise.all([decorate(top), me ? decorate([me]) : []]);
  return { players: decorated, me: mine[0] || null, total };
}

/** Một đoạn của bảng cho danh sách cuộn ảo. */
async function playerWindow(query) {
  const from = Math.max(1, Math.min(Math.trunc(Number(query.from)) || 1, 2147483647));
  const limit = Math.max(1, Math.min(Math.trunc(Number(query.limit)) || PLAYER_LIMIT, PLAYER_LIMIT));
  const [rows, total] = await Promise.all([ranking.playersFrom(from, limit), ranking.totalPlayers()]);
  return { players: await decorate(rows), total };
}

/** Tìm đúng một @username: thứ hạng và đoạn bảng quanh người đó. Không có thì { found: false }. */
async function searchPlayer(rawUsername) {
  const username = usernames.normalizeUsername(String(rawUsername || "").trim().replace(/^@+/, ""));
  const player = username ? await ranking.findPlayer({ username }) : null;
  if (!player) return { found: false };
  const from = Math.max(1, player.position - SEARCH_RADIUS);
  const [rows, total] = await Promise.all([
    ranking.playersFrom(from, player.position + SEARCH_RADIUS - from + 1),
    ranking.totalPlayers(),
  ]);
  const [decorated, [found]] = await Promise.all([decorate(rows), decorate([player])]);
  return { found: true, player: found, players: decorated, total };
}

const countMap = (rows, key) => new Map(rows.map((row) => [row[key], row._count]));
const grouped = async (model, key, ids, where = {}) =>
  ids.length
    ? countMap(await prisma[model].groupBy({ by: [key], where: { ...where, [key]: { in: ids } }, _count: true }), key)
    : new Map();

/* Mỗi bảng: mọi ứng viên công khai kèm số liệu, [{ id, title, metrics }] */
const CANDIDATES = {
  async studyset() {
    const rows = await prisma.studySet.findMany({
      where: { visibility: "public", cards: { some: {} } },
      select: { id: true, title: true, saveCount: true, viewCount: true },
    });
    const ids = rows.map((row) => row.id);
    const [completions, shares] = await Promise.all([
      grouped("completion", "refId", ids, { kind: "SET" }),
      events.countBy("share", "studyset", ids),
    ]);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: {
        completions: completions.get(row.id) || 0,
        views: row.viewCount,
        saves: row.saveCount,
        shares: shares.get(row.id) || 0,
      },
    }));
  },

  async exam() {
    const rows = await prisma.exam.findMany({
      where: { visibility: "public", hidden: false },
      select: { id: true, title: true, attemptCount: true, saveCount: true, downloadCount: true },
    });
    const ids = rows.map((row) => row.id);
    // "Xem" của bí kíp: số người đã mở trang bí kíp
    const [views, shares] = await Promise.all([
      grouped("examView", "examId", ids),
      events.countBy("share", "exam", ids),
    ]);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: {
        attempts: row.attemptCount,
        downloads: row.downloadCount,
        views: views.get(row.id) || 0,
        saves: row.saveCount,
        shares: shares.get(row.id) || 0,
      },
    }));
  },

  async bookshelf() {
    const rows = await prisma.bookshelf.findMany({
      where: { isPublished: true },
      select: { id: true, title: true, _count: { select: { books: { where: { isPublished: true } } } } },
    });
    const ids = rows.map((row) => row.id);
    const [views, saves, shares] = await Promise.all([
      events.countBy("view", "bookshelf", ids),
      grouped("bookshelfSave", "bookshelfId", ids),
      events.countBy("share", "bookshelf", ids),
    ]);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: {
        books: row._count.books,
        views: views.get(row.id) || 0,
        saves: saves.get(row.id) || 0,
        shares: shares.get(row.id) || 0,
      },
    }));
  },

  async textbook() {
    const rows = await prisma.textbook.findMany({ where: READABLE_TEXTBOOK, select: { id: true, title: true } });
    const ids = rows.map((row) => row.id);
    const [finished, views, saves, shares] = await Promise.all([
      grouped("bookReadProgress", "textbookId", ids, { completedAt: { not: null } }),
      events.countBy("view", "textbook", ids),
      grouped("textbookSave", "textbookId", ids),
      events.countBy("share", "textbook", ids),
    ]);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: {
        finished: finished.get(row.id) || 0,
        views: views.get(row.id) || 0,
        saves: saves.get(row.id) || 0,
        shares: shares.get(row.id) || 0,
      },
    }));
  },

  async folder() {
    const rows = await prisma.folder.findMany({
      where: { visibility: "public" },
      include: { items: { select: { id: true, itemType: true, refId: true, variant: true } } },
    });
    const visible = await visibleFolderItems(prisma, rows, null);
    const ids = rows.map((row) => row.id);
    const [completions, views, saves, shares] = await Promise.all([
      grouped("completion", "refId", ids, { kind: "FOLDER" }),
      events.countBy("view", "folder", ids),
      grouped("folderSave", "folderId", ids),
      events.countBy("share", "folder", ids),
    ]);
    return rows
      .filter((row) => visible.get(row.id).length)
      .map((row) => ({
        id: row.id,
        title: row.name,
        metrics: {
          completions: completions.get(row.id) || 0,
          views: views.get(row.id) || 0,
          saves: saves.get(row.id) || 0,
          shares: shares.get(row.id) || 0,
        },
      }));
  },
};

const BOARDS = {
  sets: ["studyset", cards.studySets],
  exams: ["exam", cards.exams],
  shelves: ["bookshelf", cards.bookshelves],
  books: ["textbook", cards.textbooks],
  backpacks: ["folder", cards.folders],
};

/** Mỗi bảng tối đa 10 mục: [{ item, metrics }] theo đúng thứ hạng. */
async function resources(viewerId) {
  const entries = await Promise.all(
    Object.entries(BOARDS).map(async ([board, [type, load]]) => {
      const ranked = rankResources(type, await CANDIDATES[type](), RESOURCE_LIMIT);
      const items = await load(ranked.map((row) => row.id), viewerId);
      const byId = new Map(items.map((item) => [item.id, item]));
      return [
        board,
        ranked
          .filter((row) => byId.has(row.id))
          .map((row) => ({ item: byId.get(row.id), metrics: row.metrics })),
      ];
    })
  );
  return Object.fromEntries(entries);
}

module.exports = { players, playerWindow, searchPlayer, resources };
