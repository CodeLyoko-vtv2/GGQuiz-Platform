// "Chấm thi" của một đề, dành cho người tổ chức: các đợt thi, chấm bài, công bố kết quả, phúc khảo
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const sessions = require("./examSessionService");
const notifications = require("./notificationService");
const progress = require("./progressService");
const { essayItemsFrom, gradeEssays } = require("./essayGradingService");
const { normalizeAnswers } = require("../domain/examAnswers");
const { scoreSubmission, breakdownOf } = require("../domain/participantScoring");
const {
  PART_MAX_POINTS,
  isManualQuestion,
  toTenScale,
  round2,
} = require("../domain/examScoringEngine");

const OPEN_STATUSES = new Set(["lobby", "live"]);

function resultOf(participant, questions) {
  return scoreSubmission(questions, normalizeAnswers(participant.answers), participant.grading, {
    quit: participant.status === "quit",
  });
}

/** Bài công bố theo cách cũ (điểm là số câu đúng cộng điểm tự luận, không theo thang 10 phân cấp). */
function isLegacyResult(participant) {
  return sessions.isPublished(participant) && participant.grading?.version !== 2;
}

/** Điểm đã công bố quy về thang 10, dùng làm "điểm cũ" khi phúc khảo. */
function officialOnTen(participant) {
  const max = Number(participant.maxScore) || 0;
  return max ? round2((Number(participant.score) || 0) * (PART_MAX_POINTS / max)) : 0;
}

function sanitizeInlineComments(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => ({
      id: String(item?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
      start: Math.max(0, Number(item?.start) || 0),
      end: Math.max(0, Number(item?.end) || 0),
      quote: String(item?.quote || "").slice(0, 500),
      text: String(item?.text || "").slice(0, 2000),
    }))
    .filter((item) => item.end >= item.start && item.text.trim());
}

function sanitizeVoice(raw) {
  if (!raw || typeof raw !== "object") return null;
  const dataUrl = String(raw.dataUrl || "");
  if (!dataUrl.startsWith("data:audio")) return null;
  return { dataUrl, duration: Math.max(0, Number(raw.duration) || 0) };
}

/** Chỉ giữ dữ liệu hợp lệ từ trình duyệt; câu tự động chỉ nhận điểm khi giáo viên chủ động sửa. */
function sanitizeGrading(raw, questions) {
  const source = raw && typeof raw === "object" ? raw : {};
  const items = {};
  (questions || []).forEach((question) => {
    const incoming = source.items?.[String(question.id)];
    if (!incoming) return;
    const manual = isManualQuestion(question);
    const score = toTenScale(incoming.score);
    const override = !manual && Boolean(incoming.override) && score !== null;
    const comment = String(incoming.comment || "").slice(0, 4000);
    const inlineComments = sanitizeInlineComments(incoming.inlineComments);
    const voiceComment = sanitizeVoice(incoming.voiceComment);
    if (!manual && !override && !comment && !inlineComments.length && !voiceComment) return;
    items[String(question.id)] = {
      score: manual || override ? score : null,
      maxScore: PART_MAX_POINTS,
      ...(override ? { override: true } : {}),
      comment,
      inlineComments,
      voiceComment,
    };
  });
  return { items, overallComment: String(source.overallComment || "").slice(0, 4000) };
}

async function loadOwned({ examId, sessionId }, hostId) {
  const session = await sessions.requireSessionOfExam(sessionId, examId);
  if (session.hostId !== hostId) {
    throw new HttpError(403, "Chỉ người tổ chức mới xem và chấm được đợt thi này");
  }
  return session;
}

function requireFinished(session, participantId) {
  const id = parseId(participantId, "Mã thí sinh");
  const participant = session.participants.find((item) => item.id === id);
  if (!participant) throw new HttpError(404, "Không tìm thấy thí sinh");
  if (!sessions.isFinished(participant)) throw new HttpError(400, "Thí sinh chưa nộp bài");
  return participant;
}

/** Trạng thái chấm của một đợt thi, hiển thị ở danh sách "Chấm thi". */
function gradingStatusOf(session, participants) {
  if (OPEN_STATUSES.has(session.status)) return session.status;
  if (participants.some((p) => p.reviewRequests?.length)) return "review_requested";
  const finished = participants.filter(sessions.isFinished);
  if (session.publishedAt || (finished.length && finished.every(sessions.isPublished))) {
    return "published";
  }
  if (!finished.length) return "empty";
  if (finished.some((p) => p.gradingStatus === "grading" || sessions.isPublished(p))) return "grading";
  return "pending";
}

function summaryOf(session, participants) {
  const finished = participants.filter(sessions.isFinished);
  return {
    id: session.id,
    code: session.code,
    status: session.status,
    createdAt: session.createdAt,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    publishedAt: session.publishedAt,
    durationMinutes: session.durationMinutes,
    exam: session.exam ? { id: session.exam.id, title: session.exam.title, grade: session.exam.grade } : null,
    participantCount: participants.length,
    submittedCount: finished.length,
    publishedCount: finished.filter(sessions.isPublished).length,
    pendingReviewCount: participants.reduce((sum, p) => sum + (p.reviewRequests?.length || 0), 0),
    gradingStatus: gradingStatusOf(session, participants),
  };
}

/** Các đợt thi của một đề; chỉ người tạo đề xem được. */
async function listHostedSessions(examId, hostId) {
  const id = parseId(examId, "Mã bí kíp");
  const exam = await prisma.exam.findUnique({
    where: { id },
    select: { id: true, title: true, grade: true, userId: true },
  });
  if (!exam) throw new HttpError(404, "Không tìm thấy bí kíp");
  if (exam.userId !== hostId) {
    throw new HttpError(403, "Chỉ người tạo bí kíp mới chấm được bài thi của bí kíp này");
  }
  const where = { hostId, examId: id };

  // Phòng đang chạy mà đã hết giờ thì chốt lại trước khi liệt kê
  const live = await prisma.liveExamSession.findMany({
    where: { ...where, status: "live" },
    select: { id: true },
  });
  for (const row of live) await sessions.expireIfNeeded(await sessions.loadSession(row.id));

  const rows = await prisma.liveExamSession.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      exam: { select: { id: true, title: true, grade: true } },
      participants: {
        select: {
          status: true,
          gradingStatus: true,
          reviewRequests: { where: { status: "pending" }, select: { id: true } },
        },
      },
    },
  });
  return {
    exam: { id: exam.id, title: exam.title, grade: exam.grade },
    sessions: rows.map((row) => summaryOf(row, row.participants)),
  };
}

// target = { examId, sessionId, participantId } lấy từ đường dẫn
async function getSessionOverview(target, hostId) {
  const session = await loadOwned(target, hostId);
  const questions = session.exam.questions || [];
  const pending = await prisma.examReviewRequest.findMany({
    where: { status: "pending", participant: { sessionId: session.id } },
    select: { participantId: true },
  });

  const participants = session.participants.map((participant) => {
    const published = sessions.isPublished(participant);
    const legacy = isLegacyResult(participant);
    const result = resultOf(participant, questions);
    // Kết quả đã công bố dùng đúng bản chụp điểm chính thức
    const official = published ? participant.grading?.breakdown : null;
    const finished = sessions.isFinished(participant);
    return {
      id: participant.id,
      displayName: participant.user?.displayName || "Thí sinh",
      username: participant.user?.username || "",
      selectedAgent: participant.user?.selectedAgent,
      rankTier: participant.user?.rankTier,
      status: sessions.displayStatus(participant, session),
      finished,
      published,
      legacy,
      submittedAt: participant.submittedAt,
      violationCount: participant.violationCount || 0,
      autoScore: !finished || legacy ? null : (official?.autoScore ?? result.autoScore),
      manualScore: !finished || legacy ? null : (official?.manualScore ?? result.manualScore),
      total: !finished ? null : published ? participant.score : result.total,
      maxScore: published ? participant.maxScore : PART_MAX_POINTS,
      correctCount: result.correctCount,
      autoCount: result.autoCount,
      manualCount: result.manualCount,
      pendingCount: published ? 0 : result.pendingCount,
      pendingReviews: pending.filter((row) => row.participantId === participant.id).length,
    };
  });

  const withRequests = session.participants.map((participant) => ({
    ...participant,
    reviewRequests: pending.filter((row) => row.participantId === participant.id),
  }));
  return { session: summaryOf(session, withRequests), participants };
}

async function getParticipantSheet(target, hostId) {
  const session = await loadOwned(target, hostId);
  const participant = requireFinished(session, target.participantId);
  const questions = session.exam.questions || [];
  const answers = normalizeAnswers(participant.answers);
  const requests = await prisma.examReviewRequest.findMany({
    where: { participantId: participant.id },
    orderBy: { createdAt: "desc" },
  });
  const published = sessions.isPublished(participant);
  const grading = participant.grading && typeof participant.grading === "object" ? participant.grading : {};
  const ids = session.participants.filter(sessions.isFinished).map((item) => item.id);

  return {
    session: {
      id: session.id,
      code: session.code,
      status: session.status,
      publishedAt: session.publishedAt,
      exam: { id: session.exam.id, title: session.exam.title, grade: session.exam.grade },
    },
    participant: {
      id: participant.id,
      displayName: participant.user?.displayName || "Thí sinh",
      username: participant.user?.username || "",
      selectedAgent: participant.user?.selectedAgent,
      rankTier: participant.user?.rankTier,
      status: participant.status,
      submittedAt: participant.submittedAt,
      violationCount: participant.violationCount || 0,
      published,
      legacy: isLegacyResult(participant),
      // Đã công bố thì khóa điểm, chỉ mở lại khi thí sinh yêu cầu phúc khảo
      locked: published && !requests.some((row) => row.status === "pending"),
      score: published ? participant.score : null,
      maxScore: published ? participant.maxScore : null,
    },
    // Để chuyển nhanh sang thí sinh kế tiếp
    participantIds: ids,
    questions: questions.map((question) => ({
      ...sessions.formatQuestionPrivate(question),
      studentAnswer: answers[String(question.id)]?.value || "",
    })),
    grading: { items: grading.items || {}, overallComment: grading.overallComment || "" },
    reviewRequests: requests,
  };
}

async function saveParticipantGrade(target, hostId, body = {}) {
  const session = await loadOwned(target, hostId);
  const participant = requireFinished(session, target.participantId);
  const questions = session.exam.questions || [];
  const published = sessions.isPublished(participant);
  const requests = await prisma.examReviewRequest.findMany({
    where: { participantId: participant.id, status: "pending" },
  });
  if (published && !requests.length) {
    throw new HttpError(
      409,
      "Kết quả đã công bố và được khóa. Chỉ chấm lại được khi thí sinh gửi yêu cầu phúc khảo."
    );
  }

  const previous = participant.grading && typeof participant.grading === "object" ? participant.grading : {};
  const clean = sanitizeGrading(body.grading, questions);
  const grading = {
    version: 2,
    items: clean.items,
    overallComment: clean.overallComment,
    publishedAt: previous.publishedAt || null,
  };
  const result = scoreSubmission(questions, normalizeAnswers(participant.answers), grading, {
    quit: participant.status === "quit",
  });
  grading.autoScore = result.correctCount;
  grading.autoMaxScore = result.autoCount;

  if (!published) {
    const scored = Object.values(grading.items).some((item) => item.score !== null);
    await prisma.liveExamParticipant.update({
      where: { id: participant.id },
      data: {
        grading,
        score: result.total,
        maxScore: PART_MAX_POINTS,
        gradingStatus: scored ? "grading" : "pending",
      },
    });
    return { message: "Đã lưu điểm", ...(await getParticipantSheet(target, hostId)) };
  }

  // Chấm phúc khảo: cập nhật điểm chính thức, đóng yêu cầu và báo cho thí sinh
  if (result.pendingCount) {
    throw new HttpError(400, `Vui lòng nhập điểm cho ${result.pendingCount} câu tự luận còn thiếu.`);
  }
  const now = new Date();
  const previousScore = officialOnTen(participant);
  const response = String(body.response || "").trim().slice(0, 2000);
  grading.publishedAt = grading.publishedAt || now.toISOString();
  grading.breakdown = breakdownOf(result);

  await prisma.$transaction([
    prisma.liveExamParticipant.update({
      where: { id: participant.id },
      data: { grading, score: result.total, maxScore: PART_MAX_POINTS, gradingStatus: "published" },
    }),
    prisma.examReviewRequest.updateMany({
      where: { participantId: participant.id, status: "pending" },
      data: {
        status: "resolved",
        response: response || null,
        previousScore,
        newScore: result.total,
        resolvedAt: now,
      },
    }),
    notifications.notifyMany([
      notifications.reviewResolved({
        userId: participant.userId,
        sessionId: session.id,
        participantId: participant.id,
        examId: session.examId,
        examTitle: session.exam.title,
        previousScore,
        newScore: result.total,
      }),
    ]),
  ]);
  // Phúc khảo có thể đưa bài lên mức đạt; bài đã thưởng rồi thì không thưởng lại
  await progress.onLiveResult(participant, result);
  return {
    message: "Đã cập nhật điểm phúc khảo và gửi thông báo cho thí sinh",
    ...(await getParticipantSheet(target, hostId)),
  };
}

async function publishSession(target, hostId) {
  const session = await loadOwned(target, hostId);
  if (session.status !== "ended") {
    throw new HttpError(400, "Hãy kết thúc đợt thi trước khi công bố kết quả.");
  }
  const questions = session.exam.questions || [];
  const targets = session.participants
    .filter((p) => sessions.isFinished(p) && !sessions.isPublished(p))
    .map((participant) => ({ participant, result: resultOf(participant, questions) }));

  if (!targets.length) {
    throw new HttpError(
      400,
      session.participants.some(sessions.isPublished)
        ? "Kết quả đợt thi này đã được công bố."
        : "Đợt thi chưa có bài nộp nào để công bố."
    );
  }

  const incomplete = targets.filter((item) => item.result.pendingCount > 0);
  if (incomplete.length) {
    const names = incomplete.slice(0, 5).map((item) => sessions.studentLabel(item.participant));
    const more = incomplete.length > names.length ? ` và ${incomplete.length - names.length} người khác` : "";
    throw new HttpError(
      400,
      `Còn ${incomplete.length} bài chưa chấm xong phần tự luận: ${names.join(", ")}${more}.`,
      { incompleteIds: incomplete.map((item) => item.participant.id) }
    );
  }

  const now = new Date();
  await prisma.$transaction([
    ...targets.map(({ participant, result }) => {
      const grading = participant.grading && typeof participant.grading === "object" ? participant.grading : {};
      return prisma.liveExamParticipant.update({
        where: { id: participant.id },
        data: {
          gradingStatus: "published",
          score: result.total,
          maxScore: PART_MAX_POINTS,
          grading: {
            ...grading,
            version: 2,
            items: grading.items || {},
            autoScore: result.correctCount,
            autoMaxScore: result.autoCount,
            publishedAt: now.toISOString(),
            breakdown: breakdownOf(result),
          },
        },
      });
    }),
    prisma.liveExamSession.update({ where: { id: session.id }, data: { publishedAt: now } }),
    notifications.notifyMany(
      targets.map(({ participant }) =>
        notifications.resultPublished({
          userId: participant.userId,
          sessionId: session.id,
          participantId: participant.id,
          examId: session.examId,
          examTitle: session.exam.title,
        })
      )
    ),
  ]);

  for (const { participant, result } of targets) await progress.onLiveResult(participant, result);

  return {
    message: `Đã công bố kết quả và gửi thông báo cho ${targets.length} thí sinh`,
    ...(await getSessionOverview(target, hostId)),
  };
}

/** Siêu thú AI gợi ý điểm cho các câu tự luận của một bài; không lưu, giáo viên xem rồi quyết định. */
async function suggestGrades(target, hostId) {
  const session = await loadOwned(target, hostId);
  const participant = requireFinished(session, target.participantId);
  const items = essayItemsFrom(session.exam.questions || [], normalizeAnswers(participant.answers));
  if (!items.length) throw new HttpError(400, "Bài này không có câu tự luận nào đã trả lời.");
  const { grades, overall } = await gradeEssays({ examTitle: session.exam.title, items });
  const suggestions = Object.fromEntries(
    Object.entries(grades).map(([id, grade]) => [id, { score: grade.score10, comment: grade.comment }])
  );
  return { suggestions, overall };
}

module.exports = {
  isLegacyResult,
  resultOf,
  officialOnTen,
  listHostedSessions,
  getSessionOverview,
  getParticipantSheet,
  saveParticipantGrade,
  publishSession,
  suggestGrades,
};
