// Danh sách đề thi theo bộ lọc, kèm trạng thái đã lưu và số lượt thi thử của chính người xem
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { listableExamWhere, isHiddenFrom } = require("./visibility");
const { TAKEN_WHERE } = require("./examAccess");
const { IDENTITY_SELECT } = require("./users");

// taken: đã từng dự thi thật; hosted: đã mở phòng thi cho đề đó
const FILTERS = ["all", "created", "saved", "recent", "taken", "hosted"];

const LIST_INCLUDE = {
  user: { select: IDENTITY_SELECT },
  _count: { select: { questions: true } },
};
const WITH_EXAM = { exam: { include: LIST_INCLUDE } };

// Mỗi đề một lần, giữ thứ tự của lần gần nhất
const uniqueExams = (exams) => [...new Map(exams.filter(Boolean).map((exam) => [exam.id, exam])).values()];

const FINDERS = {
  // Đề công khai, đề của mình và mọi đề mình đã thi thật (kể cả đề "chỉ có liên kết" / riêng tư của người khác)
  all: async (userId) => {
    const [listed, taken] = await Promise.all([
      prisma.exam.findMany({
        where: listableExamWhere(userId),
        include: LIST_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
      userId ? FINDERS.taken(userId) : [],
    ]);
    return [...listed, ...taken];
  },
  created: (userId) =>
    prisma.exam.findMany({ where: { userId }, include: LIST_INCLUDE, orderBy: { createdAt: "desc" } }),
  saved: async (userId) => {
    const rows = await prisma.examSave.findMany({
      where: { userId },
      include: WITH_EXAM,
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => row.exam).filter((exam) => !isHiddenFrom(exam, userId));
  },
  recent: async (userId) => {
    const rows = await prisma.examView.findMany({
      where: { userId },
      include: WITH_EXAM,
      orderBy: { viewedAt: "desc" },
    });
    return rows.map((row) => row.exam).filter((exam) => !isHiddenFrom(exam, userId));
  },
  // "taken" và "hosted" là lịch sử của chính người xem nên giữ cả đề đã bị ẩn
  taken: async (userId) => {
    const rows = await prisma.liveExamParticipant.findMany({
      where: { userId, ...TAKEN_WHERE },
      select: { session: { select: WITH_EXAM } },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => row.session.exam);
  },
  hosted: async (userId) => {
    const rows = await prisma.liveExamSession.findMany({
      where: { hostId: userId },
      select: WITH_EXAM,
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => row.exam);
  },
};

/** Trả về [{ exam, isSaved, myPracticeCount }]. Khách chỉ xem được bộ lọc "all". */
async function list(rawFilter, userId) {
  const filter = String(rawFilter || "all").toLowerCase();
  if (!FILTERS.includes(filter)) {
    throw new HttpError(400, `Bộ lọc không hợp lệ. Dùng: ${FILTERS.join(", ")}`);
  }
  if (!userId && filter !== "all") return { filter, items: [] };

  const exams = uniqueExams(await FINDERS[filter](userId));
  if (!userId) {
    return { filter, items: exams.map((exam) => ({ exam, isSaved: false, myPracticeCount: 0 })) };
  }

  const [saves, stats] = await Promise.all([
    prisma.examSave.findMany({ where: { userId }, select: { examId: true } }),
    prisma.examPracticeStat.findMany({
      where: { userId, examId: { in: exams.map((exam) => exam.id) } },
      select: { examId: true, attemptCount: true },
    }),
  ]);
  const savedIds = new Set(saves.map((row) => row.examId));
  const practiced = new Map(stats.map((row) => [row.examId, row.attemptCount]));
  return {
    filter,
    items: exams.map((exam) => ({
      exam,
      isSaved: savedIds.has(exam.id),
      myPracticeCount: practiced.get(exam.id) || 0,
    })),
  };
}

module.exports = { list };
