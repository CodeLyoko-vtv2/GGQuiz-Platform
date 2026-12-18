// Khu vực "Kết quả thi" của thí sinh: danh sách kỳ thi đã dự, chi tiết điểm và yêu cầu phúc khảo
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const sessions = require("./examSessionService");
const notifications = require("./notificationService");
const { canView } = require("./visibility");
const { isLegacyResult, resultOf } = require("./gradingService");
const { normalizeAnswers } = require("../domain/examAnswers");
const { ReviewBatchError, readReviewBatch, reviewRows, appealStateOf } = require("../domain/reviewBatch");

/** published: đã công bố điểm; pending: đang chờ chấm; ongoing: đợt thi còn đang diễn ra. */
function stateOf(participant, sessionStatus) {
  if (sessions.isPublished(participant)) return "published";
  if (sessions.isFinished(participant) || sessionStatus === "ended") return "pending";
  return "ongoing";
}

/** Các lượt thi thật của chính người xem trong một đề. */
async function listMine(examId, userId) {
  const id = parseId(examId, "Mã bí kíp");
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
    throw new HttpError(404, "Không tìm thấy bí kíp");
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
    // Mỗi lượt thi chỉ gửi phúc khảo một lần: web khóa nút khi đã gửi
    appeal: appealStateOf(requests),
  };
}

/**
 * Gửi đơn phúc khảo của một lượt thi: mọi câu đề nghị (kèm lý do) và lý do chung, trong một lần duy nhất.
 * Dòng của thí sinh được khóa trong giao dịch nên hai lần bấm cùng lúc cũng chỉ một đơn được ghi.
 */
async function submitReviewBatch(params, userId, body = {}) {
  const { session, participant } = await loadMine(params, userId);
  if (!sessions.isPublished(participant)) {
    throw new HttpError(400, "Chỉ gửi phúc khảo được sau khi kết quả được công bố.");
  }
  let batch;
  try {
    batch = readReviewBatch(body, (session.exam.questions || []).map((item) => item.id));
  } catch (error) {
    if (error instanceof ReviewBatchError) throw new HttpError(400, error.message);
    throw error;
  }

  const rows = reviewRows(batch, participant.id);
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "LiveExamParticipant" WHERE id = ${participant.id} FOR UPDATE`;
    const used = await tx.examReviewRequest.count({ where: { participantId: participant.id } });
    if (used) {
      throw new HttpError(409, "Lượt thi này đã gửi phúc khảo. Mỗi lượt thi chỉ được phúc khảo một lần.", {
        code: "REVIEW_ALREADY_SENT",
      });
    }
    await tx.examReviewRequest.createMany({ data: rows });
    await tx.appNotification.create({
      data: notifications.reviewRequested({
        hostId: session.hostId,
        sessionId: session.id,
        participantId: participant.id,
        examId: session.examId,
        examTitle: session.exam.title,
        studentName: sessions.studentLabel(participant),
        questionNumbers: batch.items.map((item) => item.number),
        whole: Boolean(batch.overall),
      }),
    });
  });

  const requests = await prisma.examReviewRequest.findMany({
    where: { participantId: participant.id },
    orderBy: { createdAt: "desc" },
  });
  return {
    message: "Đã gửi đơn phúc khảo tới giáo viên",
    reviewRequests: requests,
    appeal: appealStateOf(requests),
  };
}

module.exports = { listMine, getMine, submitReviewBatch };
