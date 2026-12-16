// Số lượt thi theo từng ngày cho trang tổng quan quản trị: Thi thử và Thi thật tách riêng.
const prisma = require("./prisma");
const { addDays, dayKey, startOfDay } = require("../domain/time");

const CHART_DAYS = 14;

/** Đếm các thời điểm theo ngày (khóa YYYY-MM-DD theo múi giờ người xem), chỉ giữ các ngày trong `keys`. */
function countByDay(times, keys, timeZone) {
  const counts = new Map(keys.map((key) => [key, 0]));
  times.forEach((time) => {
    const key = dayKey(time, timeZone);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  });
  return counts;
}

/**
 * { today: { practice, real }, daily: [{ date, practice, real }] } của CHART_DAYS ngày gần nhất tính cả hôm nay,
 * "ngày" theo múi giờ người xem. Thi thử: mỗi lượt có điểm (PracticeScore). Thi thật: mỗi bài nộp trong phòng thi.
 */
async function getAttemptStats(timeZone, now = new Date(), days = CHART_DAYS) {
  const todayKey = dayKey(now, timeZone);
  const keys = Array.from({ length: days }, (_, i) => addDays(todayKey, i + 1 - days));
  const since = startOfDay(keys[0], timeZone);

  const [practices, liveAttempts] = await Promise.all([
    prisma.practiceScore.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.liveExamParticipant.findMany({ where: { submittedAt: { gte: since } }, select: { submittedAt: true } }),
  ]);

  const practice = countByDay(practices.map((row) => row.createdAt), keys, timeZone);
  const real = countByDay(liveAttempts.map((row) => row.submittedAt), keys, timeZone);

  return {
    today: { practice: practice.get(todayKey), real: real.get(todayKey) },
    daily: keys.map((date) => ({ date, practice: practice.get(date), real: real.get(date) })),
  };
}

module.exports = { getAttemptStats, countByDay };
