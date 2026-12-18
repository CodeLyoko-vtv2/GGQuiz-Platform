// Học liệu người dùng mở được, làm ứng viên cho "Tạo tự động" hành trang (domain/folderDraft.js).
const prisma = require("./prisma");
const shop = require("../domain/shop");
const { GAME_FEATURES, keywordsOf } = require("../domain/folderDraft");
const { listableWhere, listableExamWhere, READABLE_TEXTBOOK } = require("./visibility");

const OWN_LIMIT = 30;
const MATCH_LIMIT = 15;
const BOOK_LIMIT = 30;

const titleMatches = (words) =>
  words.length ? { OR: words.map((word) => ({ title: { contains: word, mode: "insensitive" } })) } : undefined;

async function candidatesFor(userId, message) {
  const words = keywordsOf(message);
  const match = titleMatches(words);
  const [ownDecks, otherDecks, ownExams, otherExams, books, user] = await Promise.all([
    prisma.studySet.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: OWN_LIMIT,
      select: { id: true, title: true, _count: { select: { cards: true } } },
    }),
    match
      ? prisma.studySet.findMany({
          where: { AND: [listableWhere(userId), { NOT: { userId } }, match] },
          orderBy: { viewCount: "desc" },
          take: MATCH_LIMIT,
          select: { id: true, title: true, _count: { select: { cards: true } } },
        })
      : [],
    prisma.exam.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: OWN_LIMIT,
      select: { id: true, title: true, grade: true, _count: { select: { questions: true } } },
    }),
    match
      ? prisma.exam.findMany({
          where: { AND: [listableExamWhere(userId), { NOT: { userId } }, match] },
          orderBy: { attemptCount: "desc" },
          take: MATCH_LIMIT,
          select: { id: true, title: true, grade: true, _count: { select: { questions: true } } },
        })
      : [],
    prisma.textbook.findMany({
      where: { AND: [READABLE_TEXTBOOK, ...(match ? [{ OR: [match, ...words.map((word) => ({ subject: { contains: word, mode: "insensitive" } }))] }] : [])] },
      orderBy: { updatedAt: "desc" },
      take: BOOK_LIMIT,
      select: { id: true, title: true, grade: true, subject: true, totalPages: true },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { unlockedFeatures: true } }),
  ]);

  const deck = (mine) => (item) => ({ type: "deck", id: item.id, title: item.title, count: item._count.cards, mine });
  const exam = (mine) => (item) => ({ type: "exam", id: item.id, title: item.title, grade: item.grade, count: item._count.questions, mine });
  const candidates = [
    ...ownDecks.filter((item) => item._count.cards > 0).map(deck(true)),
    ...otherDecks.filter((item) => item._count.cards > 0).map(deck(false)),
    ...ownExams.filter((item) => item._count.questions > 0).map(exam(true)),
    ...otherExams.filter((item) => item._count.questions > 0).map(exam(false)),
    ...books.map((item) => ({ type: "book", id: item.id, title: item.title, grade: item.grade, subject: item.subject, pages: item.totalPages })),
  ];
  const owned = shop.ownedFeatures(user?.unlockedFeatures || []);
  const games = Object.entries(GAME_FEATURES)
    .filter(([, feature]) => owned.includes(feature))
    .map(([game]) => game);
  return { candidates, games };
}

module.exports = { candidatesFor };
