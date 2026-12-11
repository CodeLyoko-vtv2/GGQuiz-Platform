// Khu vực "Kết quả thi" của thí sinh: danh sách kỳ thi đã dự, chi tiết điểm và yêu cầu phúc khảo
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const sessions = require("./examSessionService");
const notifications = require("./notificationService");
const { canView } = require("./visibility");
const { isLegacyResult, resultOf } = require("./gradingService");
const { normalizeAnswers } = require("../domain/examAnswers");

const REASON_MAX_CHARS = 1000;

/** published: đã công bố điểm; pending: đang chờ chấm; ongoing: đợt thi còn đang diễn ra. */
function stateOf(participant, sessionStatus) {
  if (sessions.isPublished(participant)) return "published";
  if (sessions.isFinished(participant) || sessionStatus === "ended") return "pending";
  return "ongoing";
}

/** Các lượt thi thật của chính người xem trong một đề. */
async function listMine(examId, userId) {
  const id = parseId(examId, "Mã đề thi");
  const live = await prisma.liveExamParticipant.findMany({
    where: { userId, session: { examId: id, status: "live" } },
    select: { sessionId: true },
  });
  for (const row of live) await sessions.expireIfNeeded(await sessions.loadSession(row.sessionId));

  const exam = await prisma.exam.findUnique({
    where: { id },
    select: { id: true, title: true, grade: true, visibility: true, userId: true },
  });
  const rows = await prisma.liveExamParticipant.findMany({
    where: { userId, session: { examId: id } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      status: true,
      gradingStatus: true,
      score: true,
      maxScore: true,
      submittedAt: true,
      createdAt: true,
      reviewRequests: { select: { status: true } },
      session: {
        select: { id: true, code: true, status: true, startedAt: true, createdAt: true },
      },
    },
  });
  // Đề riêng tư mà chưa từng dự thi thì coi như không tồn tại
  if (!exam || (!rows.length && !canView(exam, userId))) {
    throw new HttpError(404, "Không tìm thấy đề thi");
  }

  const results = rows.map((row) => {
    const state = stateOf(row, row.session.status);
    return {
      sessionId: row.session.id,
      code: row.session.code,
      state,
      quit: row.status === "quit",
      takenAt: row.session.startedAt || row.session.createdAt,
      submittedAt: row.submittedAt,
      score: state === "published" ? row.score : null,
      maxScore: state === "published" ? row.maxScore : null,
      pendingReviews: row.reviewRequests.filter((item) => item.status === "pending").length,
    };
  });
  return {
    exam: { id: exam.id, title: exam.title, grade: exam.grade, canView: canView(exam, userId) },
    results,
  };
}

// target = { examId, sessionId } lấy từ đường dẫn
async function loadMine({ examId, sessionId }, userId) {
  const session = await sessions.requireSessionOfExam(sessionId, examId);
  const participant = session.participants.find((item) => item.userId === userId);
  if (!participant) throw new HttpError(403, "Bạn chưa tham gia đợt thi này");
  return { session, participant };
}

async function getMine(target, userId) {
  const { session, participant } = await loadMine(target, userId);
  const exam = {
    id: session.exam.id,
    title: session.exam.title,
    grade: session.exam.grade,
    canView: canView(session.exam, userId),
  };
  const info = { id: session.id, code: session.code, status: session.status, publishedAt: session.publishedAt };
  const state = stateOf(participant, session.status);
  if (state !== "published") {
    return { state, exam, session: info, submittedAt: participant.submittedAt };
  }

  const questions = session.exam.questions || [];
  const answers = normalizeAnswers(participant.answers);
  const legacy = isLegacyResult(participant);
  const grading = participant.grading && typeof participant.grading === "object" ? participant.grading : {};
  const requests = await prisma.examReviewRequest.findMany({
    where: { participantId: participant.id },
    orderBy: { createdAt: "desc" },
  });

  return {
    state,
    legacy,
    exam,
    session: info,
    participant: {
      id: participant.id,
      displayName: participant.user?.displayName || "Thí sinh",
      username: participant.user?.username || "",
      quit: participant.status === "quit",
      submittedAt: participant.submittedAt,
      score: participant.score,
      maxScore: participant.maxScore,
    },
    result: resultOf(participant, questions),
    breakdown: legacy ? null : grading.breakdown || null,
    questions: questions.map((question) => ({
      ...sessions.formatQuestionPrivate(question),
      studentAnswer: answers[String(question.id)]?.value || "",
    })),
    // Nhận xét của giáo viên cho từng câu
    feedback: grading.items || {},
    overallComment: grading.overallComment || "",
    reviewRequests: requests,
  };
}

async function createReviewRequest(params, userId, { questionId = null, reason } = {}) {
  const { session, participant } = await loadMine(params, userId);
  if (!sessions.isPublished(participant)) {
    throw new HttpError(400, "Chỉ gửi phúc khảo được sau khi kết quả được công bố.");
  }
  const text = String(reason || "").trim();
  if (!text) throw new HttpError(400, "Vui lòng nhập lý do phúc khảo.");
  if (text.length > REASON_MAX_CHARS) {
    throw new HttpError(400, `Lý do phúc khảo tối đa ${REASON_MAX_CHARS} ký tự.`);
  }

  let target = null;
  let questionNumber = 0;
  if (questionId !== null && questionId !== undefined && questionId !== "") {
    target = Number(questionId);
    questionNumber = (session.exam.questions || []).findIndex((item) => item.id === target) + 1;
    if (!questionNumber) throw new HttpError(400, "Câu hỏi không thuộc đề thi này.");
  }

  const duplicate = await prisma.examReviewRequest.findFirst({
    where: { participantId: participant.id, questionId: target, status: "pending" },
  });
  if (duplicate) {
    throw new HttpError(409, "Bạn đã gửi yêu cầu phúc khảo này, hãy chờ giáo viên xử lý.");
  }

  const [request] = await prisma.$transaction([
    prisma.examReviewRequest.create({
      data: { participantId: participant.id, questionId: target, reason: text },
    }),
    notifications.notifyMany([
      notifications.reviewRequested({
        hostId: session.hostId,
        sessionId: session.id,
        participantId: participant.id,
        examId: session.examId,
        examTitle: session.exam.title,
        studentName: sessions.studentLabel(participant),
        questionNumber,
      }),
    ]),
  ]);
  return { message: "Đã gửi yêu cầu phúc khảo tới giáo viên", request };
}

module.exports = { listMine, getMine, createReviewRequest };
