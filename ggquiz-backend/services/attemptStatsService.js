// Số lượt thi theo từng ngày cho trang tổng quan quản trị.
const prisma = require("./prisma");
const { addDays, dayKey, startOfDay } = require("../domain/time");

const CHART_DAYS = 7;

/**
 * { today, weekly: [{ date, count }] } của 7 ngày gần nhất tính cả hôm nay,
 * "ngày" theo múi giờ người xem. Tính lượt làm quiz và lượt nộp bài thi trực tiếp.
 */
async function getAttemptStats(timeZone, now = new Date()) {
  const todayKey = dayKey(now, timeZone);
  const keys = Array.from({ length: CHART_DAYS }, (_, i) => addDays(todayKey, i + 1 - CHART_DAYS));
  const since = startOfDay(keys[0], timeZone);

  const [quizzes, liveAttempts] = await Promise.all([
    prisma.quizResult.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true },
    }),
    prisma.liveExamParticipant.findMany({
      where: { submittedAt: { gte: since } },
      select: { submittedAt: true },
    }),
  ]);

  const counts = new Map(keys.map((key) => [key, 0]));
  const times = [
    ...quizzes.map((item) => item.createdAt),
    ...liveAttempts.map((item) => item.submittedAt),
  ];
  times.forEach((time) => {
    const key = dayKey(time, timeZone);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  });

  return {
    today: counts.get(todayKey),
    weekly: keys.map((date) => ({ date, count: counts.get(date) })),
  };
}

module.exports = { getAttemptStats };
