// Vòng đời phòng thi thật: mở phòng, vào phòng, làm bài, nộp và kết thúc.
const prisma = require("./prisma");
const { IDENTITY_SELECT } = require("./users");
const { HttpError, parseId } = require("./httpError");
const { scoreSubmission } = require("../domain/participantScoring");
const { PART_MAX_POINTS } = require("../domain/examScoringEngine");
const { hasFeature, lockedError } = require("./entitlements");
const { FREE_LIVE_SESSIONS } = require("../domain/shop");
const { normalizeAnswers, hasRecording, keepRecordedSpeech } = require("../domain/examAnswers");

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DISCONNECT_MS = 20_000;
const FINISHED = new Set(["submitted", "quit"]);

function isFinished(participant) {
  return FINISHED.has(participant.status);
}

/** Thí sinh được xem điểm: đã công bố, hoặc bài kiểu cũ (đề toàn trắc nghiệm hiện điểm ngay khi nộp). */
function isPublished(participant) {
  if (participant.gradingStatus === "published") return true;
  return participant.gradingStatus === "none" && isFinished(participant);
}

function generateCode() {
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

async function createUniqueCode() {
  for (let i = 0; i < 12; i += 1) {
    const code = generateCode();
    const exists = await prisma.liveExamSession.findUnique({ where: { code } });
    if (!exists) return code;
  }
  return `${generateCode()}${Date.now().toString(36).slice(-2)}`.slice(0, 8);
}

function remainingSeconds(session) {
  if (session.status === "ended") return 0;
  if (session.status !== "live" || !session.startedAt) {
    return (session.durationMinutes || 0) * 60;
  }
  const elapsed = (Date.now() - new Date(session.startedAt).getTime()) / 1000;
  return Math.max(0, Math.round((session.durationMinutes || 0) * 60 - elapsed));
}

function displayStatus(participant, session) {
  if (isFinished(participant)) return participant.status;
  if (session.status === "ended") {
    return participant.status === "waiting" ? "quit" : "submitted";
  }
  const stale = Date.now() - new Date(participant.lastSeenAt).getTime() > DISCONNECT_MS;
  if (participant.status === "in_progress" && stale) return "disconnected";
  return participant.status;
}

function formatQuestionPublic(question) {
  return {
    id: question.id,
    prompt: question.prompt,
    type: question.type,
    audioUrl: question.audioUrl,
    passage: question.passage,
    options: Array.isArray(question.options) ? question.options : [],
    meta: question.meta && typeof question.meta === "object" ? question.meta : {},
  };
}

function formatQuestionPrivate(question) {
  return {
    ...formatQuestionPublic(question),
    correctKey: question.correctKey || "",
    explanation: question.explanation || "",
  };
}

/** "Tên hiển thị (@username)" để phân biệt thí sinh trùng tên trong thông báo. */
function studentLabel(participant) {
  const { displayName = "Thí sinh", username } = participant.user || {};
  return username ? `${displayName} (@${username})` : displayName;
}

/** Thí sinh chỉ thấy điểm sau khi công bố; giám thị thấy cả điểm tạm tính. */
function formatParticipant(participant, session, { forHost = false } = {}) {
  const published = isPublished(participant);
  const grading = participant.grading && typeof participant.grading === "object" ? participant.grading : {};
  const showScore = forHost || published;
  return {
    id: participant.id,
    userId: participant.userId,
    displayName: participant.user?.displayName || "Thí sinh",
    username: participant.user?.username || "",
    selectedAgent: participant.user?.selectedAgent,
    rankTier: participant.user?.rankTier,
    status: displayStatus(participant, session),
    rawStatus: participant.status,
    violationCount: participant.violationCount || 0,
    published,
    needsGrading: isFinished(participant) && !published,
    score: showScore ? participant.score : null,
    maxScore: showScore ? participant.maxScore : null,
    ...(forHost
      ? { correctCount: grading.autoScore ?? 0, autoCount: grading.autoMaxScore ?? 0 }
      : {}),
    submittedAt: participant.submittedAt,
    lastSeenAt: participant.lastSeenAt,
    startedAt: participant.startedAt,
  };
}

function formatSession(session, { userId = null } = {}) {
  const isHost = Boolean(userId && session.hostId === userId);
  const participants = (session.participants || []).map((item) =>
    formatParticipant(item, session, { forHost: isHost })
  );
  const mine = (session.participants || []).find((item) => item.userId === userId);

  return {
    id: session.id,
    code: session.code,
    status: session.status,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    publishedAt: session.publishedAt,
    durationMinutes: session.durationMinutes,
    remainingSeconds: remainingSeconds(session),
    createdAt: session.createdAt,
    exam: session.exam
      ? {
          id: session.exam.id,
          title: session.exam.title,
          description: session.exam.description || "",
          grade: session.exam.grade,
          durationMinutes: session.exam.durationMinutes,
          questionCount: session.exam._count?.questions ?? session.exam.questions?.length ?? 0,
        }
      : null,
    host: session.host || null,
    isHost,
    participants: isHost ? participants : undefined,
    stats: isHost
      ? {
          total: participants.length,
          waiting: participants.filter((p) => p.status === "waiting").length,
          inProgress: participants.filter((p) => ["in_progress", "disconnected"].includes(p.status))
            .length,
          submitted: participants.filter((p) => p.status === "submitted").length,
          pendingGrade: participants.filter((p) => p.needsGrading).length,
          graded: participants.filter((p) => p.published).length,
          quit: participants.filter((p) => p.status === "quit").length,
          violations: participants.reduce((sum, p) => sum + (p.violationCount || 0), 0),
        }
      : undefined,
    me: mine ? formatParticipant(mine, session) : null,
  };
}

async function loadSession(id) {
  return prisma.liveExamSession.findUnique({
    where: { id: Number(id) || 0 },
    include: {
      exam: {
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
          _count: { select: { questions: true } },
        },
      },
      host: { select: IDENTITY_SELECT },
      participants: {
        include: { user: { select: IDENTITY_SELECT } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

/**
 * Dữ liệu cần ghi khi một thí sinh nộp bài: chấm tự động ngay, còn lại "Chờ chấm thi".
 * Mọi bài thi thật đều chờ giám thị công bố cả đợt mới hiện điểm.
 */
function submissionData(participant, questions, { quit = false, answers } = {}) {
  const nextAnswers =
    answers != null
      ? keepRecordedSpeech(questions, participant.answers, normalizeAnswers(answers))
      : normalizeAnswers(participant.answers);
  const previous = participant.grading && typeof participant.grading === "object" ? participant.grading : {};
  const result = scoreSubmission(questions, nextAnswers, previous, { quit });
  return {
    status: quit ? "quit" : "submitted",
    answers: nextAnswers,
    score: result.total,
    maxScore: PART_MAX_POINTS,
    gradingStatus: "pending",
    grading: {
      version: 2,
      autoScore: result.correctCount,
      autoMaxScore: result.autoCount,
      items: previous.items || {},
      overallComment: previous.overallComment || "",
      publishedAt: null,
    },
    submittedAt: new Date(),
  };
}

/** Kết thúc đợt thi: ai chưa vào làm tính bỏ cuộc, ai đang làm thì nộp bài đã lưu. */
async function endSession(session) {
  const questions = session.exam?.questions || [];
  const unfinished = (session.participants || []).filter((item) => !isFinished(item));
  const started = unfinished.filter((item) => item.status === "in_progress").length;

  await prisma.$transaction([
    prisma.liveExamSession.update({
      where: { id: session.id },
      data: { status: "ended", endedAt: new Date() },
    }),
    ...unfinished.map((item) =>
      prisma.liveExamParticipant.update({
        where: { id: item.id },
        data: submissionData(item, questions, { quit: item.status === "waiting" }),
      })
    ),
    ...(started
      ? [prisma.exam.update({ where: { id: session.examId }, data: { attemptCount: { increment: started } } })]
      : []),
  ]);

  return loadSession(session.id);
}

async function expireIfNeeded(session) {
  if (!session || session.status !== "live") return session;
  if (remainingSeconds(session) > 0) return session;
  return endSession(session);
}

/** Phòng thi đã áp hết giờ; ném 404 nếu không có. */
async function requireSession(id) {
  const session = await expireIfNeeded(await loadSession(id));
  if (!session) throw new HttpError(404, "Không tìm thấy phòng thi");
  return session;
}

/** Chấm thi và kết quả chỉ xem trong phạm vi một đề, nên đợt thi phải đúng đề trên đường dẫn. */
async function requireSessionOfExam(sessionId, examId) {
  const session = await requireSession(parseId(sessionId, "Mã đợt thi"));
  if (session.examId !== parseId(examId, "Mã bí kíp")) {
    throw new HttpError(404, "Không tìm thấy đợt thi của bí kíp này");
  }
  return session;
}

function requireParticipant(session, userId) {
  const participant = session.participants.find((item) => item.userId === userId);
  if (!participant) throw new HttpError(403, "Bạn chưa tham gia phòng thi này");
  return participant;
}

function requireHost(session, userId, message = "Chỉ giám thị mới thực hiện được thao tác này") {
  if (session.hostId !== userId) throw new HttpError(403, message);
}

/** Chưa mở khóa thì mỗi bí kíp chỉ được thi thật một lần; phòng đóng khi chưa bắt đầu không tính. */
async function assertCanHold(examId, hostId) {
  if (await hasFeature(hostId, "unlimited_live")) return;
  const held = await prisma.liveExamSession.count({ where: { examId, hostId, startedAt: { not: null } } });
  if (held >= FREE_LIVE_SESSIONS) {
    throw lockedError(
      "unlimited_live",
      "Mỗi bí kíp chỉ tổ chức thi được 1 lần. Hãy mở khóa “Tổ chức thi vô hạn” để tổ chức thêm."
    );
  }
}

async function createOrReuse(examId, hostId) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { _count: { select: { questions: true } } },
  });
  if (!exam) throw new HttpError(404, "Không tìm thấy bí kíp");
  if (exam.userId !== hostId) throw new HttpError(403, "Chỉ người tạo bí kíp mới tổ chức được kỳ thi");
  if (!exam._count.questions) throw new HttpError(400, "Bí kíp chưa có câu hỏi");

  const existing = await prisma.liveExamSession.findFirst({
    where: { examId, hostId, status: { in: ["lobby", "live"] } },
    orderBy: { createdAt: "desc" },
  });
  if (existing) {
    const session = await expireIfNeeded(await loadSession(existing.id));
    // Phòng vừa hết giờ thì mở phòng mới thay vì trả lại phòng đã đóng
    if (session.status !== "ended") {
      return { created: false, session: formatSession(session, { userId: hostId }) };
    }
  }

  // Kiểm tra sau khi tìm phòng cũ: phòng đã mở trước khi đề bị ẩn vẫn vào lại được để kết thúc, chấm
  if (exam.hidden) {
    throw new HttpError(403, "Bí kíp này đã bị quản trị viên ẩn nên không mở được phòng thi mới");
  }

  await assertCanHold(examId, hostId);

  const row = await prisma.liveExamSession.create({
    data: {
      code: await createUniqueCode(),
      examId,
      hostId,
      durationMinutes: exam.durationMinutes,
    },
  });
  return { created: true, session: formatSession(await loadSession(row.id), { userId: hostId }) };
}

async function join(rawCode, userId) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (code.length < 4) throw new HttpError(400, "Vui lòng nhập mã phòng thi");

  const found = await prisma.liveExamSession.findUnique({ where: { code }, select: { id: true } });
  if (!found) throw new HttpError(404, "Không tìm thấy phòng thi với mã này");

  let session = await requireSession(found.id);
  const joined = session.participants.some((item) => item.userId === userId);
  // Người đã dự thi nhập lại mã vẫn mở được để xem kết quả của mình; người mới thì không
  if (session.status === "ended" && !joined) throw new HttpError(400, "Kỳ thi này đã kết thúc");

  if (!joined) {
    await prisma.liveExamParticipant.create({
      data: { sessionId: session.id, userId, lastSeenAt: new Date() },
    });
    session = await loadSession(session.id);
  }
  return formatSession(session, { userId });
}

async function getForUser(sessionId, userId) {
  const session = await requireSession(sessionId);
  if (session.hostId !== userId) requireParticipant(session, userId);
  return formatSession(session, { userId });
}

async function start(sessionId, userId) {
  let session = await requireSession(sessionId);
  requireHost(session, userId, "Chỉ giám thị mới bắt đầu được kỳ thi");
  if (session.status === "ended") throw new HttpError(400, "Kỳ thi đã kết thúc");
  if (session.status === "lobby") {
    // Hai phòng chờ lỡ mở song song cũng chỉ bắt đầu được một
    await assertCanHold(session.examId, session.hostId);
    await prisma.liveExamSession.update({
      where: { id: session.id },
      data: { status: "live", startedAt: new Date() },
    });
    session = await loadSession(session.id);
  }
  return formatSession(session, { userId });
}

async function end(sessionId, userId) {
  let session = await loadSession(sessionId);
  if (!session) throw new HttpError(404, "Không tìm thấy phòng thi");
  requireHost(session, userId, "Chỉ giám thị mới kết thúc được kỳ thi");
  if (session.status !== "ended") session = await endSession(session);
  return formatSession(session, { userId });
}

/** Đề thi cho phòng thi. Đáp án và lời giải chỉ gửi cho giám thị, hoặc sau khi kết quả được công bố. */
async function getPaper(sessionId, userId) {
  const session = await requireSession(sessionId);
  const isHost = session.hostId === userId;
  const participant = session.participants.find((item) => item.userId === userId);
  if (!participant && !isHost) throw new HttpError(403, "Bạn chưa tham gia phòng thi này");
  if (session.status === "lobby") {
    return { session: formatSession(session, { userId }), questions: [], locked: true };
  }

  const finished = Boolean(participant) && isFinished(participant);
  const showKeys = isHost || (Boolean(participant) && isPublished(participant));
  const saved = normalizeAnswers(participant?.answers);
  const questions = session.exam.questions || [];
  return {
    session: formatSession(session, { userId }),
    lockedQuestionIds: questions
      .filter((q) => q.type === "speaking" && hasRecording(saved[String(q.id)]))
      .map((q) => q.id),
    questions: questions.map(showKeys ? formatQuestionPrivate : formatQuestionPublic),
    // Đã nộp thì trả lại bài của chính mình để xem lại sau khi tải lại trang
    myAnswers: finished ? saved : undefined,
    locked: false,
  };
}

async function heartbeat(sessionId, userId, answers) {
  let session = await requireSession(sessionId);
  const participant = requireParticipant(session, userId);
  if (isFinished(participant) || session.status === "ended") {
    return formatSession(session, { userId });
  }

  const nextAnswers =
    answers != null
      ? keepRecordedSpeech(session.exam.questions, participant.answers, normalizeAnswers(answers))
      : undefined;
  const entering = session.status === "live" && participant.status === "waiting";
  await prisma.liveExamParticipant.update({
    where: { id: participant.id },
    data: {
      lastSeenAt: new Date(),
      ...(nextAnswers ? { answers: nextAnswers } : {}),
      ...(entering ? { status: "in_progress", startedAt: new Date() } : {}),
    },
  });
  session = await loadSession(session.id);
  return formatSession(session, { userId });
}

async function reportViolation(sessionId, userId) {
  const session = await requireSession(sessionId);
  const participant = requireParticipant(session, userId);
  if (session.status !== "live" || isFinished(participant)) {
    return {
      violationCount: participant.violationCount,
      session: formatSession(session, { userId }),
    };
  }
  const updated = await prisma.liveExamParticipant.update({
    where: { id: participant.id },
    data: { violationCount: { increment: 1 }, lastSeenAt: new Date() },
  });
  return {
    violationCount: updated.violationCount,
    session: formatSession(await loadSession(session.id), { userId }),
  };
}

async function submit(sessionId, userId, { answers, quit = false } = {}) {
  let session = await requireSession(sessionId);
  const participant = requireParticipant(session, userId);
  if (isFinished(participant)) {
    return { alreadySubmitted: true, session: formatSession(session, { userId }) };
  }
  await prisma.liveExamParticipant.update({
    where: { id: participant.id },
    data: {
      ...submissionData(participant, session.exam.questions || [], { quit, answers }),
      lastSeenAt: new Date(),
    },
  });
  if (!quit) {
    await prisma.exam.update({
      where: { id: session.examId },
      data: { attemptCount: { increment: 1 } },
    });
  }
  session = await loadSession(session.id);
  return { alreadySubmitted: false, session: formatSession(session, { userId }) };
}

module.exports = {
  studentLabel,
  isFinished,
  isPublished,
  displayStatus,
  formatQuestionPrivate,
  loadSession,
  expireIfNeeded,
  requireSession,
  requireSessionOfExam,
  createOrReuse,
  join,
  getForUser,
  start,
  end,
  getPaper,
  heartbeat,
  reportViolation,
  submit,
};
