// XP, GGCoin, hạng và thống kê học tập. Mọi khoản thưởng đi qua grant(): ghi sổ XpEvent cùng lúc
// với cộng điểm, ràng buộc duy nhất của sổ chặn cộng hai lần và giữ giới hạn mỗi ngày.
const crypto = require("crypto");
const { isHiddenProfile } = require("../domain/roles");
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { canView, visibleFolderItems, READABLE_TEXTBOOK } = require("./visibility");
const { RANKS, RANK_UP_COIN, rankIndex, rankOfXp } = require("../domain/ranks");
const { REWARDS, coinOfXp, reachedMilestones, nextMilestone } = require("../domain/rewards");
const { dayKey, DEFAULT_TIME_ZONE } = require("../domain/time");
const { findPlayer } = require("./playerRankService");
const { stageRewardKey } = require("../domain/stageCompletion");
const { isGattai, resonate } = require("../domain/gattai");

/** Siêu thú chủ chiến đang ở dạng Gattai thì thưởng học tập được cộng hưởng (domain/gattai.js: RESONANCE). */
async function resonanceActive(userId) {
  const active = await prisma.userCompanion.findFirst({
    where: { userId, isActive: true, fusedIntoId: null, species: "fusion" },
    select: { species: true, gattaiSlots: true },
  });
  return isGattai(active);
}

// Giới hạn mỗi ngày tính theo một múi giờ cố định: múi giờ của trình duyệt do người dùng gửi lên
const today = (instant = new Date()) => dayKey(instant, DEFAULT_TIME_ZONE);

const isDuplicate = (error) => error?.code === "P2002";
const isSlotTaken = (error) => isDuplicate(error) && String(error.meta?.target || "").includes("slot");

/** Ghi một khoản và cộng điểm trong cùng giao dịch. Trả về người dùng sau khi cộng, hoặc ném lỗi trùng. */
async function record(userId, event) {
  const [, user] = await prisma.$transaction([
    prisma.xpEvent.create({ data: { userId, ...event } }),
    prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: event.xp }, ggCoin: { increment: event.coin } },
      select: { xp: true, rankTier: true },
    }),
  ]);
  return user;
}

/** Lên bậc thì ghi bậc mới và thưởng GGCoin cho từng bậc vừa vượt. Trả về số GGCoin thưởng. */
async function promote(userId, { xp, rankTier }) {
  const reached = rankOfXp(xp);
  const from = rankIndex(rankTier);
  const to = rankIndex(reached.id);
  if (to <= from) return 0;
  await prisma.user.updateMany({ where: { id: userId, rankTier }, data: { rankTier: reached.id } });
  let bonus = 0;
  for (let index = from + 1; index <= to; index += 1) {
    const coin = RANK_UP_COIN * index;
    try {
      await record(userId, { kind: "RANK_UP", refKey: RANKS[index].id, xp: 0, coin });
      bonus += coin;
    } catch (error) {
      if (!isDuplicate(error)) throw error;
    }
  }
  return bonus;
}

/**
 * Thưởng một khoản. Trả về { xp, coin } hoặc null nếu khoản này đã thưởng hay đã hết lượt trong ngày.
 * `perDay` giới hạn số khoản cùng loại trong ngày `day`.
 */
async function grant(userId, { kind, refKey, xp: baseXp, sourceId, perDay, day }) {
  // Chỉ thưởng của việc học (bảng REWARDS) được cộng hưởng; thành tựu, lên hạng thì không
  const resonance = Object.hasOwn(REWARDS, kind) && (await resonanceActive(userId).catch(() => false));
  const { xp, coin } = resonance ? resonate({ xp: baseXp, coin: coinOfXp(baseXp) }) : { xp: baseXp, coin: coinOfXp(baseXp) };
  const event = { kind, refKey: String(refKey), sourceId, xp, coin };
  const slots = perDay
    ? Array.from({ length: perDay }, (_, i) => `${day || today()}#${i + 1}`)
    : [null];
  if (await prisma.xpEvent.findUnique({ where: { userId_kind_refKey: { userId, kind, refKey: event.refKey } } })) {
    return null;
  }
  for (const slot of slots) {
    try {
      const user = await record(userId, { ...event, slot });
      return { xp, coin: coin + (await promote(userId, user)), ...(resonance ? { resonance: true } : {}) };
    } catch (error) {
      if (isSlotTaken(error)) continue;
      if (isDuplicate(error)) return null;
      throw error;
    }
  }
  return null;
}

/** Gộp nhiều khoản thành một phần thưởng để báo cho người dùng. */
function combine(rewards) {
  const earned = rewards.filter(Boolean);
  if (!earned.length) return null;
  return {
    xp: earned.reduce((sum, item) => sum + item.xp, 0),
    coin: earned.reduce((sum, item) => sum + item.coin, 0),
    ...(earned.some((item) => item.resonance) ? { resonance: true } : {}),
  };
}

/** Thưởng là phần phụ: lỗi ở đây chỉ ghi log, không làm hỏng thao tác chính (lưu, nộp bài...). */
async function safely(task) {
  try {
    return await task();
  } catch (error) {
    console.error("Progress reward error:", error);
    return null;
  }
}

/* ---------- Tạo học liệu ---------- */

/** Dấu vân nội dung: xóa rồi tạo lại đúng nội dung cũ không được thưởng thêm. */
function fingerprint(texts) {
  const distinct = [...new Set(texts.map((text) => String(text || "").trim().toLowerCase()).filter(Boolean))];
  return {
    count: distinct.length,
    key: crypto.createHash("sha1").update(distinct.sort().join("\n")).digest("hex"),
  };
}

async function rewardCreation(userId, kind, sourceId, texts) {
  const rule = REWARDS[kind];
  const { count, key } = fingerprint(texts);
  if (count < rule.minItems) return null;
  if (await prisma.xpEvent.findFirst({ where: { userId, kind, sourceId }, select: { id: true } })) return null;
  return grant(userId, { kind, refKey: key, sourceId, xp: rule.xp, perDay: rule.perDay });
}

const onSetSaved = (userId, set) =>
  safely(() => rewardCreation(userId, "CREATE_SET", set.id, set.cards.map((card) => card.term)));

const onExamSaved = (userId, exam) =>
  safely(() =>
    rewardCreation(userId, "CREATE_EXAM", exam.id, exam.questions.map((question) => question.prompt))
  );

/* ---------- Hoàn thành ---------- */

function markCompleted(userId, kind, refId) {
  return prisma.completion.upsert({
    where: { userId_kind_refId: { userId, kind, refId } },
    update: {},
    create: { userId, kind, refId },
  });
}

/** Người học báo đã đi hết bộ thẻ (một trong hai chế độ học); `cardIds` là các thẻ đã lật qua. */
async function completeSet(userId, rawSetId, cardIds) {
  const id = parseId(rawSetId, "ID bộ thẻ");
  const set = await prisma.studySet.findUnique({
    where: { id },
    select: { id: true, userId: true, visibility: true, cards: { select: { id: true } } },
  });
  if (!set) throw new HttpError(404, "Không tìm thấy bộ thẻ");
  if (!canView(set, userId)) throw new HttpError(403, "Bạn không có quyền truy cập bộ thẻ này");

  const seen = new Set(Array.isArray(cardIds) ? cardIds.map(Number) : []);
  if (!set.cards.length || set.cards.some((card) => !seen.has(card.id))) {
    throw new HttpError(400, "Bạn chưa học hết các thẻ của bộ này");
  }
  await markCompleted(userId, "SET", id);
  const rule = REWARDS.SET_COMPLETE;
  if (set.cards.length < rule.minItems) return null;
  return safely(() =>
    grant(userId, { kind: "SET_COMPLETE", refKey: id, xp: rule.xp, perDay: rule.perDay })
  );
}

/**
 * Một lượt làm đề (thi thử hoặc thi thật) đã có điểm. Đạt khi đúng ít nhất nửa số câu;
 * câu tự luận tính là đúng khi được từ 5/10.
 */
async function rewardAttempt(userId, refKey, result, instant) {
  const rule = REWARDS.PRACTICE;
  const questions = Object.values(result.questions);
  const passed = questions.filter((item) => item.isCorrect || (item.isManual && item.score10 >= 5)).length;
  if (questions.length < rule.minItems || passed < questions.length * rule.passRatio) return null;
  return grant(userId, { kind: "PRACTICE", refKey, xp: rule.xp, perDay: rule.perDay, day: today(instant) });
}

/** Thi thử: giữ lại điểm (không giữ bài làm) cho biểu đồ và thưởng nếu đạt. */
const onPractice = (userId, examId, result) =>
  safely(async () => {
    const row = await prisma.practiceScore.create({ data: { userId, examId, score: result.total } });
    return rewardAttempt(userId, `practice:${row.id}`, result, row.createdAt);
  });

/** Thi thật: thưởng khi điểm được công bố, để không lộ đạt / trượt trước đó. */
const onLiveResult = (participant, result) =>
  safely(() =>
    rewardAttempt(participant.userId, `live:${participant.id}`, result, participant.submittedAt || new Date())
  );

/* ---------- Hành trang ---------- */

const onBackpackEquipped = (userId, folderId) =>
  safely(async () => {
    const rule = REWARDS.CREATE_BACKPACK;
    return grant(userId, { kind: "CREATE_BACKPACK", refKey: folderId, xp: rule.xp, perDay: rule.perDay });
  });

/** Sau khi đánh dấu một chặng: mọi chặng người học thấy được đều xong thì tính là hoàn thành hành trang. */
const onStageProgress = (userId, folderId) =>
  safely(async () => {
    const folder = await prisma.folder.findUnique({ where: { id: folderId }, include: { items: true } });
    if (!folder) return null;
    const items = (await visibleFolderItems(prisma, [folder], userId)).get(folder.id);
    if (!items.length) return null;
    const done = await prisma.folderItemProgress.count({
      where: { userId, itemId: { in: items.map((item) => item.id) } },
    });
    if (done < items.length) return null;
    await markCompleted(userId, "FOLDER", folder.id);
    const rule = REWARDS.BACKPACK_COMPLETE;
    return grant(userId, { kind: "BACKPACK_COMPLETE", refKey: folder.id, xp: rule.xp, perDay: rule.perDay });
  });

/**
 * Một chặng vừa được xác thực hoàn thành (services/stageCompletionService.js): thưởng chặng (một lần cho mỗi
 * học liệu, dù trang bị ở nhiều balo), rồi xét hoàn thành cả hành trang.
 */
const onStageComplete = (userId, folderId, item) =>
  safely(async () => {
    const rule = REWARDS.STAGE_COMPLETE;
    const stage = await grant(userId, {
      kind: "STAGE_COMPLETE",
      refKey: stageRewardKey(item),
      sourceId: folderId,
      xp: rule.xp,
      perDay: rule.perDay,
    });
    return combine([stage, await onStageProgress(userId, folderId)]);
  });

/* ---------- Sách ---------- */

const PAGE_INTERVAL_MS = 2000;
const PAGES_PER_REPORT = 2;
// Sách chưa khai số trang thì tin trình đọc, nhưng không nhận sách mỏng hơn mức này
const MIN_REPORTED_PAGES = 8;

/**
 * Trình đọc gửi các trang đang mở sau khi chúng nằm trên màn hình một lúc. Mỗi lần nhận tối đa hai
 * trang và cách nhau ít nhất 2 giây, nên không thể khai "đọc hết" bằng một yêu cầu.
 */
async function recordBookPages(userId, rawBookId, body = {}) {
  const textbookId = parseId(rawBookId, "Mã sách");
  const book = await prisma.textbook.findFirst({
    where: { id: textbookId, ...READABLE_TEXTBOOK },
    select: { totalPages: true },
  });
  if (!book) throw new HttpError(404, "Không tìm thấy sách");
  const total = book.totalPages || Number(body.numPages) || 0;
  const pages = [...new Set((Array.isArray(body.pages) ? body.pages : []).map(Number))]
    .filter((page) => Number.isInteger(page) && page >= 1 && page <= total)
    .slice(0, PAGES_PER_REPORT);
  if (!pages.length) return { reward: null };

  const where = { userId_textbookId: { userId, textbookId } };
  const current = await prisma.bookReadProgress.findUnique({ where });
  if (current?.completedAt) return { reward: null, completed: true };
  const fresh = pages.filter((page) => !current?.pages.includes(page));
  if (!fresh.length || (current && Date.now() - current.updatedAt.getTime() < PAGE_INTERVAL_MS)) {
    return { reward: null, read: current?.pages.length || 0 };
  }

  const read = [...(current?.pages || []), ...fresh];
  const completed = total >= MIN_REPORTED_PAGES && read.filter((page) => page <= total).length >= total;
  const data = { pages: read, completedAt: completed ? new Date() : null };
  await prisma.bookReadProgress.upsert({ where, update: data, create: { userId, textbookId, ...data } });
  const reward = completed
    ? await safely(() =>
        grant(userId, { kind: "BOOK_COMPLETE", refKey: textbookId, xp: REWARDS.BOOK_COMPLETE.xp })
      )
    : null;
  return { reward, completed, read: read.length };
}

/* ---------- Lượt lưu từ người khác ---------- */

// Tài khoản chưa xác nhận email hoặc đã bị khóa không được tính, để khó dùng tài khoản rác
const REAL_SAVER = { status: "active", verificationToken: null };

const SAVE_COUNTS = {
  studyset: (ownerId) =>
    prisma.studySetSave.count({
      where: { studySet: { userId: ownerId }, userId: { not: ownerId }, user: REAL_SAVER },
    }),
  exam: (ownerId) =>
    prisma.examSave.count({
      where: { exam: { userId: ownerId }, userId: { not: ownerId }, user: REAL_SAVER },
    }),
  folder: (ownerId) =>
    prisma.folderSave.count({
      where: { folder: { userId: ownerId }, userId: { not: ownerId }, user: REAL_SAVER },
    }),
};

/** Thưởng các mốc tổng lượt lưu mà chủ học liệu đã chạm; mỗi mốc một lần duy nhất. */
const onSaveCount = (ownerId, category) =>
  safely(async () => {
    const total = await SAVE_COUNTS[category](ownerId);
    const rewards = [];
    for (const { threshold, xp } of reachedMilestones(category, total)) {
      rewards.push(await grant(ownerId, { kind: `SAVES_${category.toUpperCase()}`, refKey: threshold, xp }));
    }
    return combine(rewards);
  });

/* ---------- Hồ sơ ---------- */

async function savedStat(userId, category) {
  const total = await SAVE_COUNTS[category](userId);
  return { total, next: nextMilestone(category, total) };
}

async function statsOf(userId) {
  const completed = (kind) => prisma.completion.count({ where: { userId, kind } });
  const [setCount, examCount, folderCount, setSaves, examSaves, folderSaves, setsDone, foldersDone, books, practiced, lived] =
    await Promise.all([
      prisma.studySet.count({ where: { userId } }),
      prisma.exam.count({ where: { userId } }),
      prisma.folder.count({ where: { userId } }),
      savedStat(userId, "studyset"),
      savedStat(userId, "exam"),
      savedStat(userId, "folder"),
      completed("SET"),
      completed("FOLDER"),
      prisma.bookReadProgress.count({ where: { userId, completedAt: { not: null } } }),
      prisma.examPracticeStat.findMany({ where: { userId }, select: { examId: true } }),
      prisma.liveExamParticipant.findMany({
        where: { userId, status: "submitted" },
        select: { session: { select: { examId: true } } },
      }),
    ]);
  const exams = new Set([...practiced.map((row) => row.examId), ...lived.map((row) => row.session.examId)]);
  return {
    studyset: { created: setCount, saves: setSaves, completed: setsDone },
    exam: { created: examCount, saves: examSaves, practiced: exams.size },
    folder: { created: folderCount, saves: folderSaves, completed: foldersDone },
    book: { completed: books },
  };
}

const CHART_POINTS = 10;

/** Điểm thang 10 các lượt gần đây, cũ trước mới sau. Chỉ trả cho chính chủ. */
async function scoreHistory(userId) {
  const [practice, real] = await Promise.all([
    prisma.practiceScore.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: CHART_POINTS,
      select: { score: true, createdAt: true, exam: { select: { title: true } } },
    }),
    prisma.liveExamParticipant.findMany({
      where: { userId, gradingStatus: "published", status: "submitted" },
      orderBy: { submittedAt: "desc" },
      take: CHART_POINTS,
      select: {
        score: true,
        maxScore: true,
        submittedAt: true,
        session: { select: { exam: { select: { title: true } } } },
      },
    }),
  ]);
  return {
    practice: practice
      .map((row) => ({ score: row.score, at: row.createdAt, title: row.exam.title }))
      .reverse(),
    real: real
      .map((row) => ({
        score: row.maxScore ? Math.round((row.score / row.maxScore) * 1000) / 100 : 0,
        at: row.submittedAt,
        title: row.session.exam.title,
      }))
      .reverse(),
  };
}

async function getProfileProgress(username, viewerId) {
  const owner = await prisma.user.findUnique({
    where: { username: String(username || "").toLowerCase() },
    select: { id: true, status: true, role: true },
  });
  if (!owner || owner.status === "banned" || isHiddenProfile(owner, viewerId)) throw new HttpError(404, "Không tìm thấy người dùng");
  const isOwner = owner.id === viewerId;
  // Mốc đã đạt trước khi có hệ thưởng (hoặc bị lỡ do lỗi) được cộng bù khi chủ xem hồ sơ
  if (isOwner) {
    for (const category of Object.keys(SAVE_COUNTS)) await onSaveCount(owner.id, category);
  }
  const [user, stats, scores, player] = await Promise.all([
    prisma.user.findUnique({ where: { id: owner.id }, select: { xp: true, rankTier: true } }),
    statsOf(owner.id),
    isOwner ? scoreHistory(owner.id) : null,
    findPlayer({ id: owner.id }),
  ]);
  // position: thứ hạng trên bảng xếp hạng (null khi tài khoản không nằm trong bảng)
  return { xp: user.xp, rankTier: user.rankTier, position: player?.position ?? null, stats, scores };
}

/** Web đã hiện hộp chúc mừng cho hạng hiện tại. */
async function markRankSeen(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { rankTier: true } });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  await prisma.user.update({ where: { id: userId }, data: { seenRankTier: user.rankTier } });
  return { seenRankTier: user.rankTier };
}

module.exports = {
  grant,
  safely,
  combine,
  onSetSaved,
  onExamSaved,
  completeSet,
  onPractice,
  onLiveResult,
  onBackpackEquipped,
  onStageProgress,
  onStageComplete,
  recordBookPages,
  onSaveCount,
  getProfileProgress,
  markRankSeen,
};
