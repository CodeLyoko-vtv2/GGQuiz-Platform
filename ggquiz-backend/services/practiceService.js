// Chấm bài thi thử: câu có đáp án chấm máy, câu tự luận do trợ thủ AI chấm ngay
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { assertCanOpenExam } = require("./examAccess");
const { essayItemsFrom, gradeEssays } = require("./essayGradingService");
const progress = require("./progressService");
const { normalizeAnswers } = require("../domain/examAnswers");
const {
  scoreExam,
  isManualQuestion,
  isBlankAnswer,
  answerValue,
} = require("../domain/examScoringEngine");

/** Cộng lượt chung của đề (xếp hạng thịnh hành) và lượt thi thử của riêng người này. */
function countPractice(userId, examId) {
  return prisma.$transaction([
    prisma.exam.update({ where: { id: examId }, data: { attemptCount: { increment: 1 } } }),
    prisma.examPracticeStat.upsert({
      where: { userId_examId: { userId, examId } },
      create: { userId, examId, attemptCount: 1 },
      update: { attemptCount: { increment: 1 }, lastAttemptAt: new Date() },
    }),
  ]);
}

async function gradePractice({ examId, userId, answers, regrade = false }) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { questions: { orderBy: { sortOrder: "asc" } } },
  });
  if (!exam) throw new HttpError(404, "Không tìm thấy bí kíp");
  await assertCanOpenExam(exam, userId);

  // Thi thử không lưu bài làm vào đâu cả (không vào Chấm thi / Kết quả thi), chỉ đếm lượt.
  // Mỗi lần nộp tính một lượt; bấm chấm lại không tính thêm.
  if (!regrade) await countPractice(userId, examId);

  const normalized = normalizeAnswers(answers);
  const items = essayItemsFrom(exam.questions, normalized);
  let grades = {};
  let overall = "";
  let aiError = "";
  if (items.length) {
    try {
      ({ grades, overall } = await gradeEssays({ examTitle: exam.title, items }));
    } catch (error) {
      // Vẫn trả điểm phần tự động; trình duyệt cho bấm chấm lại phần tự luận
      if (!(error instanceof HttpError)) console.error("Practice essay grading error:", error);
      aiError =
        error instanceof HttpError
          ? error.message
          : "Trợ thủ linh thú chưa chấm được phần tự luận lúc này. Vui lòng thử lại sau.";
    }
  }

  const manualScores = Object.fromEntries(
    Object.entries(grades).map(([id, grade]) => [id, grade.score10])
  );
  const result = scoreExam(exam.questions, normalized, manualScores);

  const comments = {};
  exam.questions.forEach((question) => {
    if (!isManualQuestion(question)) return;
    if (grades[question.id]) comments[question.id] = grades[question.id].comment;
    else if (isBlankAnswer(answerValue(normalized, question.id))) {
      comments[question.id] = "Bạn chưa trả lời câu này.";
    }
  });

  // Chỉ lượt nộp đầu mới ghi điểm và xét thưởng; chấm lại phần tự luận thì không
  const reward = regrade ? null : await progress.onPractice(userId, examId, result);

  return { result, comments, overallComment: overall, aiError, reward };
}

module.exports = { gradePractice };
