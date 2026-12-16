// Tìm kiếm chung trên toàn hệ thống và tìm bộ thẻ theo thuật ngữ. Không phân biệt chữ hoa/thường.
const prisma = require("./prisma");
const { LEARNER_WHERE } = require("../domain/roles");
const cards = require("./resourceCards");
const { IDENTITY_SELECT } = require("./users");
const { listableWhere, listableExamWhere, READABLE_TEXTBOOK } = require("./visibility");

const LIMIT = 48;
const QUERY_MAX = 100;

const clean = (value) => String(value || "").trim().slice(0, QUERY_MAX);
const contains = (text) => ({ contains: text, mode: "insensitive" });

/** Trả về { total, ids } của một bảng theo điều kiện. */
async function match(model, where, orderBy) {
  const [total, rows] = await Promise.all([
    prisma[model].count({ where }),
    prisma[model].findMany({ where, orderBy, take: LIMIT, select: { id: true } }),
  ]);
  return { total, ids: rows.map((row) => row.id) };
}

async function users(q) {
  // "@an" tìm theo tên người dùng "an"; tên hiển thị vẫn so với đúng chuỗi đã gõ
  const handle = q.replace(/^@+/, "");
  const where = {
    status: "active",
    verificationToken: null,
    ...LEARNER_WHERE,
    OR: [{ displayName: contains(q) }, ...(handle ? [{ username: contains(handle) }] : [])],
  };
  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ xp: "desc" }, { id: "asc" }],
      take: LIMIT,
      select: { ...IDENTITY_SELECT, xp: true },
    }),
  ]);
  const ids = rows.map((row) => row.id);
  const countPublic = async (model, visible) =>
    new Map(
      (ids.length
        ? await prisma[model].groupBy({ by: ["userId"], where: { ...visible, userId: { in: ids } }, _count: true })
        : []
      ).map((row) => [row.userId, row._count])
    );
  const [sets, exams] = await Promise.all([
    countPublic("studySet", { visibility: "public" }),
    countPublic("exam", { visibility: "public", hidden: false }),
  ]);
  return {
    total,
    items: rows.map((row) => ({ ...row, setCount: sets.get(row.id) || 0, examCount: exams.get(row.id) || 0 })),
  };
}

const recent = { createdAt: "desc" };

const SEARCHES = {
  async users(q) {
    return users(q);
  },
  async sets(q, viewerId) {
    const where = { AND: [listableWhere(viewerId), { OR: [{ title: contains(q) }, { description: contains(q) }] }] };
    const { total, ids } = await match("studySet", where, recent);
    return { total, items: await cards.studySets(ids, viewerId) };
  },
  async exams(q, viewerId) {
    const where = {
      AND: [listableExamWhere(viewerId), { OR: [{ title: contains(q) }, { description: contains(q) }, { subject: contains(q) }, { grade: contains(q) }] }],
    };
    const { total, ids } = await match("exam", where, recent);
    return { total, items: await cards.exams(ids, viewerId) };
  },
  async shelves(q, viewerId) {
    const where = { isPublished: true, OR: [{ title: contains(q) }, { description: contains(q) }] };
    const { total, ids } = await match("bookshelf", where, [{ order: "asc" }, { id: "asc" }]);
    return { total, items: await cards.bookshelves(ids, viewerId) };
  },
  async books(q, viewerId) {
    const where = {
      AND: [READABLE_TEXTBOOK, { OR: [{ title: contains(q) }, { subject: contains(q) }, { grade: contains(q) }] }],
    };
    const { total, ids } = await match("textbook", where, recent);
    return { total, items: await cards.textbooks(ids, viewerId) };
  },
  async backpacks(q, viewerId) {
    const visible = viewerId ? { OR: [{ visibility: "public" }, { userId: viewerId }] } : { visibility: "public" };
    const { total, ids } = await match("folder", { AND: [visible, { name: contains(q) }] }, { updatedAt: "desc" });
    return { total, items: await cards.folders(ids, viewerId) };
  },
};

/** { query, results: { users: { total, items }, sets, exams, shelves, books, backpacks } } */
async function search(rawQuery, viewerId) {
  const query = clean(rawQuery);
  const entries = await Promise.all(
    Object.entries(SEARCHES).map(async ([type, find]) => [
      type,
      query ? await find(query, viewerId) : { total: 0, items: [] },
    ])
  );
  return { query, results: Object.fromEntries(entries) };
}

/** Id các bộ thẻ người này mở được có thuật ngữ hoặc định nghĩa chứa chuỗi tìm. */
async function setIdsByTerm(rawQuery, viewerId) {
  const q = clean(rawQuery);
  if (!q) return { ids: [] };
  const rows = await prisma.card.findMany({
    where: {
      studySet: { OR: [{ visibility: { not: "private" } }, { userId: viewerId }] },
      OR: [{ term: contains(q) }, { definition: contains(q) }],
    },
    distinct: ["studySetId"],
    select: { studySetId: true },
    take: 500,
  });
  return { ids: rows.map((row) => row.studySetId) };
}

module.exports = { search, setIdsByTerm };
