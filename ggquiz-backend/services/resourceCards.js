// Nạp học liệu theo danh sách id ở đúng dạng mà thẻ ngoài danh sách của web đang dùng.
// Dùng chung cho Đại sảnh huyền thoại và trang tìm kiếm; thứ tự trả về theo `ids`.
const prisma = require("./prisma");
const { IDENTITY_SELECT } = require("./users");
const { formatFolder, summarize } = require("./folderService");
const { formatStudySet } = require("../domain/studySetContent");
const { formatExam } = require("../domain/examPresenter");
const { withSaved } = require("./librarySaveService");

const inOrder = (ids, rows) => {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
};

const user = { select: IDENTITY_SELECT };

async function studySets(ids, viewerId) {
  if (!ids.length) return [];
  const [rows, saves] = await Promise.all([
    prisma.studySet.findMany({ where: { id: { in: ids } }, include: { user, cards: { select: { id: true } } } }),
    viewerId ? prisma.studySetSave.findMany({ where: { userId: viewerId, studySetId: { in: ids } } }) : [],
  ]);
  const saved = new Set(saves.map((row) => row.studySetId));
  return inOrder(ids, rows).map((set) => formatStudySet(set, { isSaved: saved.has(set.id) }));
}

async function exams(ids, viewerId) {
  if (!ids.length) return [];
  const where = { userId: viewerId, examId: { in: ids } };
  const [rows, saves, stats] = await Promise.all([
    prisma.exam.findMany({ where: { id: { in: ids } }, include: { user, _count: { select: { questions: true } } } }),
    viewerId ? prisma.examSave.findMany({ where }) : [],
    viewerId ? prisma.examPracticeStat.findMany({ where }) : [],
  ]);
  const saved = new Set(saves.map((row) => row.examId));
  const practiced = new Map(stats.map((row) => [row.examId, row.attemptCount]));
  return inOrder(ids, rows).map((exam) => ({
    ...formatExam(exam, { isSaved: saved.has(exam.id) }),
    myPracticeCount: practiced.get(exam.id) || 0,
    canView: true,
  }));
}

async function bookshelves(ids, viewerId) {
  if (!ids.length) return [];
  const rows = await prisma.bookshelf.findMany({
    where: { id: { in: ids } },
    include: { books: { where: { isPublished: true }, orderBy: { createdAt: "desc" } } },
  });
  const shelves = inOrder(ids, rows).map(({ thumbnailUrl: _unused, ...shelf }) => ({
    ...shelf,
    bookCount: shelf.books.length,
  }));
  return withSaved(viewerId, "bookshelf", shelves);
}

async function textbooks(ids, viewerId) {
  if (!ids.length) return [];
  const rows = await prisma.textbook.findMany({ where: { id: { in: ids } } });
  return withSaved(viewerId, "textbook", inOrder(ids, rows));
}

async function folders(ids, viewerId) {
  if (!ids.length) return [];
  const rows = await prisma.folder.findMany({
    where: { id: { in: ids } },
    include: { user, items: { select: { id: true, itemType: true, refId: true, variant: true } } },
  });
  const ordered = inOrder(ids, rows);
  const [summary, saves] = await Promise.all([
    summarize(ordered, viewerId),
    viewerId ? prisma.folderSave.findMany({ where: { userId: viewerId, folderId: { in: ids } } }) : [],
  ]);
  const saved = new Set(saves.map((row) => row.folderId));
  return ordered.map((folder) =>
    formatFolder(folder, { ...summary.get(folder.id), owner: folder.user, isSaved: saved.has(folder.id) })
  );
}

module.exports = { studySets, exams, bookshelves, textbooks, folders };
