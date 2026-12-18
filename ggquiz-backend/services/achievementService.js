// Thành tựu: tính chỉ số từ lịch sử học, mở khóa, thưởng XP và lịch chuyên cần.
const prisma = require("./prisma");
const { isHiddenProfile } = require("../domain/roles");
const { HttpError } = require("./httpError");
const progress = require("./progressService");
const { canView } = require("./visibility");
const rules = require("../domain/achievements");
const { dayKey, addDays, startOfDay, DEFAULT_TIME_ZONE } = require("../domain/time");

// Ngày điểm danh và chuỗi luôn tính theo giờ Việt Nam, như ở Đồng hồ thời không
const today = () => dayKey(new Date(), DEFAULT_TIME_ZONE);

// Tài khoản chưa xác nhận email hoặc đã bị khóa không được tính là "cộng đồng"
const REAL_USER = { status: "active", verificationToken: null };

const HOUR_MS = 3600000;
const formatters = new Map();

/** Phút trong ngày của một mốc thời gian, nhìn từ `timeZone`. */
function minuteOfDay(instant, timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" })
    );
  }
  const [hour, minute] = formatters.get(timeZone).format(instant).split(":").map(Number);
  return hour * 60 + minute;
}

const activityRow = (userId, kind, refId, at, timeZone) => ({
  userId,
  kind,
  refId,
  at,
  bucket: new Date(Math.floor(at.getTime() / HOUR_MS) * HOUR_MS),
  minute: minuteOfDay(at, timeZone),
});

/** Ghi một buổi học. Lỗi chỉ ghi log: không được làm hỏng thao tác chính. */
async function recordActivity(userId, kind, refId, timeZone = DEFAULT_TIME_ZONE) {
  if (!userId || !Number.isInteger(refId) || refId <= 0) return;
  try {
    await prisma.studyActivity.createMany({
      data: [activityRow(userId, kind, refId, new Date(), timeZone)],
      skipDuplicates: true,
    });
  } catch (error) {
    console.error("Record activity error:", error);
  }
}

/** Dựng lại nhật ký từ dữ liệu có trước khi hệ thành tựu ra đời. Chạy lại không nhân đôi. */
async function backfillActivities(userId) {
  const own = { where: { userId } };
  const [completions, quizzes, practices, lives, books, stages] = await Promise.all([
    prisma.completion.findMany({ where: { userId, kind: "SET" } }),
    prisma.quizResult.findMany({ ...own, select: { studySetId: true, createdAt: true } }),
    prisma.practiceScore.findMany(own),
    prisma.liveExamParticipant.findMany({
      where: { userId, submittedAt: { not: null } },
      select: { sessionId: true, submittedAt: true },
    }),
    prisma.bookReadProgress.findMany(own),
    prisma.folderItemProgress.findMany({ ...own, include: { item: { select: { folderId: true } } } }),
  ]);
  const data = [
    ...completions.map((row) => ["set", row.refId, row.completedAt]),
    ...quizzes.map((row) => ["set", row.studySetId, row.createdAt]),
    ...practices.map((row) => ["practice", row.examId, row.createdAt]),
    ...lives.map((row) => ["live", row.sessionId, row.submittedAt]),
    ...books.map((row) => ["book", row.textbookId, row.completedAt || row.updatedAt]),
    ...stages.map((row) => ["stage", row.item.folderId, row.completedAt]),
  ].map(([kind, refId, at]) => activityRow(userId, kind, refId, at, DEFAULT_TIME_ZONE));
  if (data.length) await prisma.studyActivity.createMany({ data, skipDuplicates: true });
  return data.length;
}

/** Số linh thú đã sưu tầm: mỗi loài một, Siêu thú hợp thể tính thêm là một linh thú riêng. */
function companionCount(rows) {
  const species = new Set(rows.flatMap((row) => (row.species === "fusion" ? row.fusedFrom : [row.species])));
  return species.size + (rows.some((row) => row.species === "fusion") ? 1 : 0);
}

/** Số lượt người khác đã lưu hoặc chia sẻ học liệu của người này. */
async function communityCount(userId) {
  const others = { userId: { not: userId }, user: REAL_USER };
  const [sets, exams, folders] = await Promise.all([
    prisma.studySet.findMany({ where: { userId }, select: { id: true } }),
    prisma.exam.findMany({ where: { userId }, select: { id: true } }),
    prisma.folder.findMany({ where: { userId }, select: { id: true } }),
  ]);
  const owned = [
    ["studyset", sets],
    ["exam", exams],
    ["folder", folders],
  ]
    .filter(([, rows]) => rows.length)
    .map(([type, rows]) => ({ type, refId: { in: rows.map((row) => row.id) } }));
  const counts = await Promise.all([
    prisma.studySetSave.count({ where: { studySet: { userId }, ...others } }),
    prisma.examSave.count({ where: { exam: { userId }, ...others } }),
    prisma.folderSave.count({ where: { folder: { userId }, ...others } }),
    owned.length ? prisma.resourceEvent.count({ where: { kind: "share", OR: owned, ...others } }) : 0,
  ]);
  return counts.reduce((sum, value) => sum + value, 0);
}

const checkInDays = async (userId) =>
  (await prisma.checkIn.findMany({ where: { userId }, select: { day: true } })).map((row) => row.day);

/** Mọi chỉ số dùng để xét thành tựu. */
async function metricsOf(userId) {
  const { DAWN } = rules;
  const [
    decksDone,
    publicDecks,
    practiceStat,
    liveAttempts,
    perfectPractice,
    liveScores,
    stagesDone,
    booksDone,
    backpacksDone,
    dawnRows,
    companions,
    community,
    days,
    roleplayDone,
  ] = await Promise.all([
    prisma.completion.count({ where: { userId, kind: "SET" } }),
    prisma.studySet.count({ where: { userId, visibility: "public" } }),
    prisma.examPracticeStat.aggregate({ where: { userId }, _sum: { attemptCount: true } }),
    prisma.liveExamParticipant.count({ where: { userId, status: "submitted" } }),
    prisma.practiceScore.count({ where: { userId, score: { gte: 10 } } }),
    // Thi thật chỉ tính khi điểm đã công bố, để không lộ kết quả trước
    prisma.liveExamParticipant.findMany({
      where: { userId, status: "submitted", gradingStatus: "published" },
      select: { score: true, maxScore: true },
    }),
    prisma.folderItemProgress.count({ where: { userId } }),
    prisma.bookReadProgress.count({ where: { userId, completedAt: { not: null } } }),
    prisma.completion.count({ where: { userId, kind: "FOLDER" } }),
    prisma.studyActivity.findMany({
      where: { userId, minute: { gte: DAWN.from, lt: DAWN.to } },
      select: { at: true },
    }),
    prisma.userCompanion.findMany({ where: { userId }, select: { species: true, fusedFrom: true } }),
    communityCount(userId),
    checkInDays(userId),
    prisma.roleplaySession.count({ where: { userId, completed: true } }),
  ]);
  const streaks = rules.streaksOf(days, today());
  return {
    decksDone,
    publicDecks,
    attempts: (practiceStat._sum.attemptCount || 0) + liveAttempts,
    perfectScores: perfectPractice + liveScores.filter((row) => row.maxScore && row.score >= row.maxScore).length,
    stagesDone,
    booksDone,
    backpacksDone,
    roleplayDone,
    dawnSessions: dawnRows.length,
    dawnMornings: rules.countMornings(dawnRows.map((row) => row.at)),
    companions: companionCount(companions),
    community,
    bestDayStreak: streaks.day.best,
    bestWeekStreak: streaks.week.best,
    currentDayStreak: streaks.day.current,
    currentWeekStreak: streaks.week.current,
  };
}

/** Mở một thành tựu: thưởng trước (không thể cộng hai lần), rồi ghi sổ thành tựu. */
async function unlock(userId, item) {
  const xp = rules.RARITY_XP[item.rarity];
  const reward = await progress.grant(userId, { kind: "ACHIEVEMENT", refKey: item.key, xp });
  // Đã thưởng từ lần trước (ghi sổ thành tựu bị lỡ) thì lấy lại đúng số đã cộng
  const paid =
    reward ||
    (await prisma.xpEvent.findUnique({
      where: { userId_kind_refKey: { userId, kind: "ACHIEVEMENT", refKey: item.key } },
    })) ||
    { xp: 0, coin: 0 };
  const created = await prisma.userAchievement.createMany({
    data: [{ userId, key: item.key, xp: paid.xp, coin: paid.coin }],
    skipDuplicates: true,
  });
  return created.count ? reward : null;
}

const running = new Map();

async function runSync(userId) {
  const have = new Set(
    (await prisma.userAchievement.findMany({ where: { userId }, select: { key: true } })).map((row) => row.key)
  );
  // Lần đầu của người này: dựng lại nhật ký buổi học từ lịch sử cũ
  if (!have.size) await backfillActivities(userId);
  const metrics = await metricsOf(userId);
  const fresh = rules.reached(metrics).filter((item) => !have.has(item.key));
  const rewards = [];
  for (const item of fresh) rewards.push(await unlock(userId, item));
  return { metrics, reward: progress.combine(rewards) };
}

/**
 * Xét lại toàn bộ thành tựu của một người. Các lời gọi trùng lúc dùng chung một lượt, nhưng khoản thưởng
 * chỉ báo cho lời gọi đã khởi động lượt đó: lời gọi nhập vào cũng báo thì người dùng thấy "+XP" hai lần
 * cho một khoản chỉ cộng một lần.
 */
function sync(userId) {
  const joined = running.get(userId);
  if (joined) return joined.then((result) => ({ ...result, reward: null }));
  const started = runSync(userId).finally(() => running.delete(userId));
  running.set(userId, started);
  return started;
}

const presentUnlocked = (row) => ({
  key: row.key,
  unlockedAt: row.unlockedAt.toISOString(),
  xp: row.xp,
  coin: row.coin,
});

/** Xét thành tựu của chính mình và trả về những cái chưa được thông báo. */
async function syncMine(userId) {
  const { reward } = await sync(userId);
  const unseen = await prisma.userAchievement.findMany({
    where: { userId, seenAt: null },
    orderBy: { unlockedAt: "asc" },
  });
  return { unseen: unseen.map(presentUnlocked), reward };
}

async function markSeen(userId, keys) {
  if (!Array.isArray(keys) || keys.length > rules.ACHIEVEMENTS.length) {
    throw new HttpError(400, "Danh sách thành tựu không hợp lệ");
  }
  await prisma.userAchievement.updateMany({
    where: { userId, key: { in: keys.map(String) }, seenAt: null },
    data: { seenAt: new Date() },
  });
  return { ok: true };
}

async function requireUser(username, viewerId) {
  const user = await prisma.user.findUnique({
    where: { username: String(username || "").toLowerCase() },
    select: { id: true, displayName: true, username: true, selectedAgent: true, rankTier: true, status: true, role: true },
  });
  if (!user || user.status === "banned" || isHiddenProfile(user, viewerId)) throw new HttpError(404, "Không tìm thấy người dùng");
  const { status: _hidden, role: _role, ...identity } = user;
  return identity;
}

/** Bảng thành tựu công khai của một người. */
async function getByUsername(username, viewerId) {
  const user = await requireUser(username, viewerId);
  const { metrics, reward } = await sync(user.id);
  const rows = await prisma.userAchievement.findMany({
    where: { userId: user.id },
    orderBy: [{ unlockedAt: "desc" }, { id: "desc" }],
  });
  const isOwner = user.id === viewerId;
  return {
    user,
    isOwner,
    unlocked: rows.map(presentUnlocked),
    featured: rules.featuredKey(rows),
    progress: Object.fromEntries(rules.ACHIEVEMENTS.map((item) => [item.key, Math.min(metrics[item.metric] || 0, item.goal)])),
    streaks: { day: metrics.currentDayStreak, week: metrics.currentWeekStreak },
    best: { day: metrics.bestDayStreak, week: metrics.bestWeekStreak },
    // Thưởng chỉ báo cho chính chủ
    reward: isOwner ? reward : null,
  };
}

const TITLE_SOURCES = {
  set: (ids) => prisma.studySet.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, userId: true, visibility: true } }),
  practice: (ids) => prisma.exam.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, userId: true, visibility: true } }),
  live: async (ids) =>
    (
      await prisma.liveExamSession.findMany({
        where: { id: { in: ids } },
        select: { id: true, exam: { select: { title: true } } },
      })
    ).map((row) => ({ id: row.id, title: row.exam.title, visibility: "public" })),
  book: async (ids) =>
    (await prisma.textbook.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })).map((row) => ({
      ...row,
      visibility: "public",
    })),
  // Buổi hội thoại không có tên riêng: hiện tên bộ thẻ hoặc tình huống tự mô tả
  roleplay: async (ids) =>
    (
      await prisma.roleplaySession.findMany({
        where: { id: { in: ids } },
        select: { id: true, deck: true, customScenario: true },
      })
    ).map((row) => ({ id: row.id, title: row.deck?.title || row.customScenario, visibility: "public" })),
  stage: async (ids) =>
    (
      await prisma.folder.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, userId: true, visibility: true } })
    ).map((row) => ({ ...row, title: row.name })),
};

/** Tên học liệu theo loại buổi học, chỉ những cái chủ tài khoản còn xem được. */
async function titlesFor(rows, userId) {
  const entries = await Promise.all(
    Object.entries(TITLE_SOURCES).map(async ([kind, load]) => {
      const ids = [...new Set(rows.filter((row) => row.kind === kind).map((row) => row.refId))];
      const found = ids.length ? await load(ids) : [];
      return [kind, new Map(found.filter((item) => canView(item, userId)).map((item) => [item.id, item.title]))];
    })
  );
  return Object.fromEntries(entries);
}

/**
 * Lịch chuyên cần một tháng ("YYYY-MM"), chia ngày theo múi giờ người xem. Người khác chỉ thấy
 * số buổi theo loại; tên học liệu đã học là chuyện riêng của chủ tài khoản.
 */
async function calendar(username, viewerId, rawMonth, timeZone) {
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(rawMonth)) ? String(rawMonth) : today().slice(0, 7);
  const user = await requireUser(username, viewerId);
  const isOwner = user.id === viewerId;
  const first = `${month}-01`;
  const next = `${addDays(first, 31).slice(0, 7)}-01`;

  const [rows, checkIns] = await Promise.all([
    prisma.studyActivity.findMany({
      where: { userId: user.id, at: { gte: startOfDay(first, timeZone), lt: startOfDay(next, timeZone) } },
      orderBy: { at: "asc" },
    }),
    prisma.checkIn.findMany({ where: { userId: user.id, day: { gte: first, lt: next } }, select: { day: true } }),
  ]);
  const titles = isOwner ? await titlesFor(rows, user.id) : null;

  const days = {};
  const dayOf = (key) => (days[key] ||= { checkedIn: false, items: new Map() });
  for (const { day } of checkIns) dayOf(day).checkedIn = true;
  for (const row of rows) {
    const items = dayOf(dayKey(row.at, timeZone)).items;
    const title = titles?.[row.kind].get(row.refId) || null;
    const key = isOwner ? `${row.kind}:${row.refId}` : row.kind;
    const item = items.get(key) || { kind: row.kind, title, count: 0 };
    item.count += 1;
    items.set(key, item);
  }
  return {
    month,
    days: Object.fromEntries(
      Object.entries(days).map(([key, value]) => [key, { checkedIn: value.checkedIn, items: [...value.items.values()] }])
    ),
  };
}

/** Huy hiệu nổi bật của nhiều người cùng lúc: Map<userId, mã>. */
async function featuredFor(userIds) {
  const rows = await prisma.userAchievement.findMany({ where: { userId: { in: userIds } } });
  const byUser = new Map();
  for (const row of rows) byUser.set(row.userId, [...(byUser.get(row.userId) || []), row]);
  return new Map([...byUser].map(([userId, list]) => [userId, rules.featuredKey(list)]));
}

module.exports = {
  recordActivity,
  backfillActivities,
  metricsOf,
  sync,
  syncMine,
  markSeen,
  getByUsername,
  calendar,
  featuredFor,
};
