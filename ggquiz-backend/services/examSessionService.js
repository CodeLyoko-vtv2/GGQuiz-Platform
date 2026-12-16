// Vòng đời phòng thi thật: mở phòng, vào phòng, làm bài, nộp và kết thúc.
const prisma = require("./prisma");
const { IDENTITY_SELECT } = require("./users");
const { HttpError, parseId } = require("./httpError");
const { scoreSubmission } = require("../domain/participantScoring");
const { PART_MAX_POINTS } = require("../domain/examScoringEngine");
const { normalizeAnswers, hasRecording, keepRecordedSpeech } = require("../domain/examAnswers");
const { liveExamBlocks, blockMessage, shouldAutoEnd } = require("../domain/liveExamGuards");
const { pickActiveRoom, activeRoomMessage } = require("../domain/activeRoom");
const { readProctorReason, readLockReason } = require("../domain/proctor");
const presence = require("./proctorPresence");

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
      ? {
          correctCount: grading.autoScore ?? 0,
          autoCount: grading.autoMaxScore ?? 0,
          // Đang bị khóa đề (thanh bên AI...) và cảnh báo gần nhất, cho màn hình "Giám sát trực tiếp"
          proctor: isFinished(participant) ? null : presence.presenceOf(participant.id),
        }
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

/**
 * Mọi thí sinh đã nộp thì kết thúc phòng ngay. Điều kiện trạng thái nằm trong câu lệnh cập nhật nên hai người
 * nộp cùng lúc chỉ kết thúc một lần. Lúc này không còn bài dở nên không cần nộp hộ ai.
 */
async function endIfAllSubmitted(session) {
  const participants = session.participants || [];
  const state = { status: session.status, total: participants.length, finished: participants.filter(isFinished).length };
  if (!shouldAutoEnd(state)) return session;
  const { count } = await prisma.liveExamSession.updateMany({
    where: { id: session.id, status: "live" },
    data: { status: "ended", endedAt: new Date() },
  });
  return count ? loadSession(session.id) : session;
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

const OPEN_STATUSES = ["lobby", "live"];
const ROOM_SELECT = {
  id: true,
  code: true,
  status: true,
  examId: true,
  startedAt: true,
  durationMinutes: true,
  exam: { select: { title: true } },
};

/** Phòng (dữ liệu theo ROOM_SELECT) sau khi áp hết giờ: phòng quá giờ được kết thúc trước khi xét. */
async function settledRoom(room) {
  if (room.status !== "live" || remainingSeconds(room) > 0) return room;
  const session = await expireIfNeeded(await loadSession(room.id));
  return { ...room, status: session?.status || "ended" };
}

const roomInfo = (room) => ({
  id: room.id,
  status: room.status,
  examId: room.examId,
  examTitle: room.exam?.title || "",
  code: room.code,
});

/**
 * Phòng thi đang giữ chân tài khoản (đang tổ chức, hoặc có lượt thi chưa nộp), hoặc null.
 * `exceptSessionId`: bỏ qua chính phòng đang thao tác.
 */
async function findActiveRoom(userId, { exceptSessionId = null } = {}) {
  const [hostedRows, attemptRows] = await Promise.all([
    prisma.liveExamSession.findMany({
      where: { hostId: userId, status: { in: OPEN_STATUSES } },
      select: ROOM_SELECT,
      orderBy: { createdAt: "desc" },
    }),
    prisma.liveExamParticipant.findMany({
      where: { userId, status: { in: ["waiting", "in_progress"] }, session: { status: { in: OPEN_STATUSES } } },
      select: { status: true, session: { select: ROOM_SELECT } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const hosted = [];
  for (const row of hostedRows) hosted.push(roomInfo(await settledRoom(row)));
  const attempts = [];
  for (const row of attemptRows) {
    const room = await settledRoom(row.session);
    // Phòng vừa hết giờ thì bài đã được thu: lượt thi không còn dở nữa
    attempts.push({ status: room.status === "ended" ? "submitted" : row.status, session: roomInfo(room) });
  }
  return pickActiveRoom({ hosted, attempts }, { exceptSessionId });
}

/** Ném 409 `code: "ACTIVE_ROOM"` (kèm phòng đang giữ chân) nếu tài khoản đang ở một phòng thi khác. */
async function assertNoOtherRoom(userId, action, exceptSessionId = null) {
  const active = await findActiveRoom(userId, { exceptSessionId });
  if (active) throw new HttpError(409, activeRoomMessage(active, action), { code: "ACTIVE_ROOM", active });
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
  await assertNoOtherRoom(hostId, "host");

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
    if (session.hostId === userId) {
      throw new HttpError(400, "Bạn là giám thị của phòng thi này nên không vào thi bằng mã phòng được.");
    }
    await assertNoOtherRoom(userId, "join", session.id);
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

/** Lý do chặn bắt đầu / kết thúc / hủy của phòng thi đã tải (xem domain/liveExamGuards.js). */
function blocksOf(session) {
  const participants = session.participants || [];
  return liveExamBlocks({
    status: session.status,
    remainingSeconds: remainingSeconds(session),
    total: participants.length,
    finished: participants.filter((item) => FINISHED.has(displayStatus(item, session))).length,
  });
}

async function start(sessionId, userId) {
  let session = await requireSession(sessionId);
  requireHost(session, userId, "Chỉ giám thị mới bắt đầu được kỳ thi");
  if (session.status === "ended") throw new HttpError(400, "Kỳ thi đã kết thúc");
  const blocked = blocksOf(session).start;
  if (session.status === "lobby" && blocked) throw new HttpError(409, blockMessage("start", blocked));
  if (session.status === "lobby") {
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
  session = await expireIfNeeded(session);
  if (session.status !== "ended") {
    const blocked = blocksOf(session).end;
    if (blocked) throw new HttpError(409, blockMessage("end", blocked));
    session = await endSession(session);
  }
  return formatSession(session, { userId });
}

/** Hủy phòng thi chưa bắt đầu tính giờ: xóa phòng cùng danh sách thí sinh đang chờ (chưa ai làm bài). */
async function cancel(sessionId, userId) {
  const session = await requireSession(sessionId);
  requireHost(session, userId, "Chỉ giám thị mới hủy được phòng thi");
  const blocked = blocksOf(session).cancel;
  if (blocked) throw new HttpError(409, blockMessage("cancel", blocked));
  // Điều kiện trạng thái nằm trong câu lệnh xóa: phòng vừa được bắt đầu ở tab khác thì không bị xóa
  const { count } = await prisma.liveExamSession.deleteMany({ where: { id: session.id, status: "lobby" } });
  if (!count) throw new HttpError(409, blockMessage("cancel", "RUNNING"));
  return { examId: session.examId };
}

/**
 * Thí sinh rời phòng chờ khi giám thị chưa bắt đầu tính giờ, để được vào phòng khác.
 * Điều kiện nằm trong câu lệnh xóa: phòng vừa được bắt đầu ở nơi khác thì không rời được nữa.
 */
async function leave(sessionId, userId) {
  const session = await requireSession(sessionId);
  const participant = requireParticipant(session, userId);
  const { count } = await prisma.liveExamParticipant.deleteMany({
    where: { id: participant.id, status: "waiting", session: { status: "lobby" } },
  });
  if (!count) throw new HttpError(409, "Kỳ thi đã bắt đầu nên không rời phòng chờ được nữa.");
  presence.clear(participant.id);
  return { examId: session.examId };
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

async function heartbeat(sessionId, userId, answers, { lock } = {}) {
  let session = await requireSession(sessionId);
  const participant = requireParticipant(session, userId);
  if (isFinished(participant) || session.status === "ended") {
    presence.clear(participant.id);
    return formatSession(session, { userId });
  }
  // Ứng dụng cũ không gửi trạng thái khóa: giữ nguyên điều đã biết
  if (lock !== undefined) presence.reportLock(participant.id, readLockReason(lock));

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

/** Một lần cảnh báo gian lận; `reason` xem domain/proctor.js. Lý do khóa đề thì giám thị thấy ngay đề đang khóa. */
async function reportViolation(sessionId, userId, { reason } = {}) {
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
  const kind = readProctorReason(reason);
  presence.recordViolation(participant.id, kind, { lock: readLockReason(kind) });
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
  presence.clear(participant.id);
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
  session = await endIfAllSubmitted(await loadSession(session.id));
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
  findActiveRoom,
  join,
  leave,
  getForUser,
  start,
  end,
  cancel,
  getPaper,
  heartbeat,
  reportViolation,
  submit,
};
