// Đại sảnh huyền thoại: bảng người học và các bảng học liệu được yêu thích.
const prisma = require("./prisma");
const cards = require("./resourceCards");
const events = require("./resourceEventService");
const achievements = require("./achievementService");
const { IDENTITY_SELECT } = require("./users");
const { visibleFolderItems, READABLE_TEXTBOOK } = require("./visibility");
const { rankResources, comparePlayers } = require("../domain/popularity");

const PLAYER_LIMIT = 50;
const RESOURCE_LIMIT = 10;
const PLAYER_WHERE = { status: "active", verificationToken: null };
const PLAYER_SELECT = { ...IDENTITY_SELECT, xp: true };

/** 50 người đứng đầu và vị trí của người xem (kể cả khi ở ngoài bảng). */
async function players(viewerId) {
  // Chỉ lấy các cột để xếp thứ tự; người bằng XP ở cuối bảng vẫn phải xét đủ để xếp theo tên
  const edge = await prisma.user.findMany({
    where: PLAYER_WHERE,
    orderBy: { xp: "desc" },
    skip: PLAYER_LIMIT - 1,
    take: 1,
    select: { xp: true },
  });
  const pool = await prisma.user.findMany({
    where: { ...PLAYER_WHERE, ...(edge.length ? { xp: { gte: edge[0].xp } } : {}) },
    select: PLAYER_SELECT,
  });
  const top = pool.sort(comparePlayers).slice(0, PLAYER_LIMIT);

  const me =
    viewerId && !top.some((user) => user.id === viewerId)
      ? await prisma.user.findFirst({ where: { id: viewerId, ...PLAYER_WHERE }, select: PLAYER_SELECT })
      : null;
  let myPosition = null;
  if (me) {
    const [higher, ties] = await Promise.all([
      prisma.user.count({ where: { ...PLAYER_WHERE, xp: { gt: me.xp } } }),
      prisma.user.findMany({ where: { ...PLAYER_WHERE, xp: me.xp }, select: { id: true, displayName: true, xp: true } }),
    ]);
    myPosition = higher + ties.filter((other) => comparePlayers(other, me) < 0).length + 1;
  }

  const featured = await achievements.featuredFor([...top, ...(me ? [me] : [])].map((user) => user.id));
  const present = (user, position) => ({ ...user, position, achievement: featured.get(user.id) || null });
  return {
    players: top.map((user, index) => present(user, index + 1)),
    me: me ? present(me, myPosition) : null,
  };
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
        saves: row.saveCount,
        shares: shares.get(row.id) || 0,
        views: row.viewCount,
      },
    }));
  },

  async exam() {
    const rows = await prisma.exam.findMany({
      where: { visibility: "public", hidden: false },
      select: { id: true, title: true, attemptCount: true, saveCount: true, downloadCount: true },
    });
    const shares = await events.countBy("share", "exam", rows.map((row) => row.id));
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: {
        attempts: row.attemptCount,
        saves: row.saveCount,
        downloads: row.downloadCount,
        shares: shares.get(row.id) || 0,
      },
    }));
  },

  async bookshelf() {
    const rows = await prisma.bookshelf.findMany({
      where: { isPublished: true },
      select: { id: true, title: true, _count: { select: { books: { where: { isPublished: true } } } } },
    });
    const shares = await events.countBy("share", "bookshelf", rows.map((row) => row.id));
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: { books: row._count.books, shares: shares.get(row.id) || 0 },
    }));
  },

  async textbook() {
    const rows = await prisma.textbook.findMany({ where: READABLE_TEXTBOOK, select: { id: true, title: true } });
    const ids = rows.map((row) => row.id);
    const [finished, shares, views] = await Promise.all([
      grouped("bookReadProgress", "textbookId", ids, { completedAt: { not: null } }),
      events.countBy("share", "textbook", ids),
      events.countBy("view", "textbook", ids),
    ]);
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      metrics: {
        finished: finished.get(row.id) || 0,
        shares: shares.get(row.id) || 0,
        views: views.get(row.id) || 0,
      },
    }));
  },

  async folder() {
    const rows = await prisma.folder.findMany({
      where: { visibility: "public" },
      include: { items: { select: { id: true, itemType: true, refId: true, variant: true } } },
    });
    const visible = await visibleFolderItems(prisma, rows, null);
    const itemIds = [...visible.values()].flatMap((items) => items.map((item) => item.id));
    const [stageDone, fullDone] = await Promise.all([
      grouped("folderItemProgress", "itemId", itemIds),
      grouped("completion", "refId", rows.map((row) => row.id), { kind: "FOLDER" }),
    ]);
    return rows
      .filter((row) => visible.get(row.id).length)
      .map((row) => {
        const items = visible.get(row.id);
        return {
          id: row.id,
          title: row.name,
          metrics: {
            stages: items.length,
            stageCompletions: items.reduce((sum, item) => sum + (stageDone.get(item.id) || 0), 0),
            fullCompletions: fullDone.get(row.id) || 0,
          },
        };
      });
  },
};

const BOARDS = {
  sets: ["studyset", cards.studySets],
  exams: ["exam", cards.exams],
  shelves: ["bookshelf", cards.bookshelves],
  books: ["textbook", cards.textbooks],
  backpacks: ["folder", cards.folders],
};

/** Mỗi bảng tối đa 10 mục: [{ item, metrics, score }] theo đúng thứ hạng. */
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
          .map((row) => ({ item: byId.get(row.id), metrics: row.metrics, score: row.score })),
      ];
    })
  );
  return Object.fromEntries(entries);
}

module.exports = { players, resources };
