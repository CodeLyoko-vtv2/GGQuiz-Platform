// Số liệu trang "Tổng quan hệ thống" của Admin: 5 thẻ tổng, biểu đồ lượt thi và 5 bảng Top.
// Admin thấy mọi học liệu (kể cả riêng tư), nên không đi qua các điều kiện hiển thị công khai.
const prisma = require("./prisma");
const { LEARNER_WHERE } = require("../domain/roles");
const { IDENTITY_SELECT } = require("./users");
const { getAttemptStats } = require("./attemptStatsService");
const { mergeTop } = require("../domain/adminStats");

const TOP = 10;
const ACTIVE_DAYS = 30;

/** Map<id, số dòng> của một bảng đếm theo cột `key`, lấy `take` nhóm nhiều nhất. */
async function topCounts(model, key, where = {}, take = TOP) {
  const rows = await prisma[model].groupBy({
    by: [key],
    where,
    _count: { _all: true },
    orderBy: { _count: { [key]: "desc" } },
    take,
  });
  return new Map(rows.map((row) => [row[key], row._count._all]));
}

/** Map<id, số dòng> chỉ cho các id đã biết. */
async function countsFor(model, key, ids, where = {}) {
  if (!ids.length) return new Map();
  const rows = await prisma[model].groupBy({ by: [key], where: { ...where, [key]: { in: ids } }, _count: { _all: true } });
  return new Map(rows.map((row) => [row[key], row._count._all]));
}

async function topUsers(now) {
  const since = new Date(now.getTime() - ACTIVE_DAYS * 86400000);
  const activity = await topCounts("studyActivity", "userId", { at: { gte: since } });
  const byXp = await prisma.user.findMany({
    where: { deletionRequestedAt: null, ...LEARNER_WHERE },
    orderBy: { xp: "desc" },
    take: TOP,
    select: { id: true },
  });
  const ids = mergeTop([[...activity.keys()], byXp.map((row) => row.id)], TOP * 2);
  const users = await prisma.user.findMany({
    where: { id: { in: ids }, ...LEARNER_WHERE },
    select: { ...IDENTITY_SELECT, email: true, xp: true },
  });
  return users
    .map((user) => ({ ...user, activity: activity.get(user.id) || 0 }))
    .sort((a, b) => b.activity - a.activity || b.xp - a.xp || a.id - b.id)
    .slice(0, TOP);
}

async function topStudySets() {
  const [completions, byViews] = await Promise.all([
    topCounts("completion", "refId", { kind: "SET" }),
    prisma.studySet.findMany({ orderBy: { viewCount: "desc" }, take: TOP, select: { id: true } }),
  ]);
  const ids = mergeTop([[...completions.keys()], byViews.map((row) => row.id)], TOP * 2);
  const [sets, done] = await Promise.all([
    prisma.studySet.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true, viewCount: true, saveCount: true, user: { select: IDENTITY_SELECT }, _count: { select: { cards: true } } },
    }),
    countsFor("completion", "refId", ids, { kind: "SET" }),
  ]);
  return sets
    .map(({ _count, ...set }) => ({ ...set, cardCount: _count.cards, completions: done.get(set.id) || 0 }))
    .sort((a, b) => b.completions - a.completions || b.viewCount - a.viewCount || b.saveCount - a.saveCount || a.id - b.id)
    .slice(0, TOP);
}

async function topExams() {
  return prisma.exam.findMany({
    orderBy: [{ attemptCount: "desc" }, { id: "asc" }],
    take: TOP,
    select: { id: true, title: true, grade: true, attemptCount: true, hidden: true, user: { select: IDENTITY_SELECT } },
  });
}

async function topFolders() {
  const [completions, bySaves, recent] = await Promise.all([
    topCounts("completion", "refId", { kind: "FOLDER" }),
    topCounts("folderSave", "folderId"),
    prisma.folder.findMany({ orderBy: { id: "desc" }, take: TOP, select: { id: true } }),
  ]);
  const ids = mergeTop([[...completions.keys()], [...bySaves.keys()], recent.map((row) => row.id)], TOP * 2);
  const [folders, done, saves] = await Promise.all([
    prisma.folder.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true, user: { select: IDENTITY_SELECT }, _count: { select: { items: true } } },
    }),
    countsFor("completion", "refId", ids, { kind: "FOLDER" }),
    countsFor("folderSave", "folderId", ids),
  ]);
  return folders
    .map(({ _count, ...folder }) => ({
      ...folder,
      stageCount: _count.items,
      completions: done.get(folder.id) || 0,
      saves: saves.get(folder.id) || 0,
    }))
    .sort((a, b) => b.completions - a.completions || b.saves - a.saves || a.id - b.id)
    .slice(0, TOP);
}

async function topTextbooks() {
  const [readers, recent] = await Promise.all([
    topCounts("bookReadProgress", "textbookId"),
    prisma.textbook.findMany({ orderBy: { id: "desc" }, take: TOP, select: { id: true } }),
  ]);
  const ids = mergeTop([[...readers.keys()], recent.map((row) => row.id)], TOP * 2);
  const [books, finished] = await Promise.all([
    prisma.textbook.findMany({
      where: { id: { in: ids } },
      select: { id: true, title: true, grade: true, subject: true, bookshelf: { select: { id: true, title: true } } },
    }),
    countsFor("bookReadProgress", "textbookId", ids, { completedAt: { not: null } }),
  ]);
  return books
    .map((book) => ({ ...book, readers: readers.get(book.id) || 0, finished: finished.get(book.id) || 0 }))
    .sort((a, b) => b.readers - a.readers || b.finished - a.finished || a.id - b.id)
    .slice(0, TOP);
}

async function dashboard(timeZone, now = new Date()) {
  const [users, studySets, exams, folders, textbooks, attempts, tops] = await Promise.all([
    prisma.user.count({ where: LEARNER_WHERE }),
    prisma.studySet.count(),
    prisma.exam.count(),
    prisma.folder.count(),
    prisma.textbook.count(),
    getAttemptStats(timeZone, now),
    Promise.all([topUsers(now), topStudySets(), topExams(), topFolders(), topTextbooks()]),
  ]);
  const [topUserRows, topSetRows, topExamRows, topFolderRows, topBookRows] = tops;
  return {
    cards: { users, studySets, exams, folders, textbooks },
    attempts,
    top: {
      users: topUserRows,
      studySets: topSetRows,
      exams: topExamRows,
      folders: topFolderRows,
      textbooks: topBookRows,
    },
  };
}

module.exports = { dashboard };
