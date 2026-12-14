// Hạn mức hỏi AI của trợ thủ (lượt hôm nay / tuần này), dùng chung cho chat, biên soạn và hội thoại.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const rules = require("../domain/companions");
const { dayKey, addDays, DEFAULT_TIME_ZONE } = require("../domain/time");
const { activeCompanion, requireOwn } = require("./companionRoster");

const QUOTA_CODE = "COMPANION_QUOTA";

/** Hạn mức tính theo ngày giờ Việt Nam, tuần bắt đầu thứ Hai. */
function quotaDays(now = new Date()) {
  const today = dayKey(now, DEFAULT_TIME_ZONE);
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return { today, monday: addDays(today, -weekday) };
}

/** Số lượt đã dùng của từng trợ thủ: Map<id, { today, week }>. */
async function usageOf(ids) {
  const { today, monday } = quotaDays();
  const rows = await prisma.companionUsage.findMany({
    where: { companionId: { in: ids }, day: { gte: monday } },
  });
  return new Map(
    ids.map((id) => {
      const mine = rows.filter((row) => row.companionId === id);
      return [
        id,
        {
          today: mine.find((row) => row.day === today)?.count || 0,
          week: mine.reduce((sum, row) => sum + row.count, 0),
        },
      ];
    })
  );
}

/**
 * Giữ chỗ một lượt hỏi. Mặc định là trợ thủ đang làm chủ chiến; phòng hội thoại truyền `companionId`
 * của trợ thủ đang gọi. Trả về { companion, release }, `release()` hoàn lại lượt khi câu hỏi không
 * được trả lời. Trợ thủ đang quá tải không giới hạn.
 */
async function reserveQuestion(userId, { companionId } = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  const companion = companionId ? await requireOwn(userId, companionId) : await activeCompanion(userId);
  const unlimited = rules.isOvercharged(companion);
  const { today } = quotaDays();
  const where = { companionId_day: { companionId: companion.id, day: today } };

  if (!unlimited) {
    const usage = (await usageOf([companion.id])).get(companion.id);
    if (usage.week >= rules.weeklyLimit(companion)) {
      throw new HttpError(429, "Trợ thủ đã dùng hết lượt hỏi của tuần này. Hãy tăng sao hoặc cường hóa để hỏi tiếp.", { code: QUOTA_CODE });
    }
  }
  // Cộng trước rồi mới so, để nhiều yêu cầu song song không vượt hạn mức ngày
  const row = await prisma.companionUsage.upsert({
    where,
    update: { count: { increment: 1 } },
    create: { companionId: companion.id, day: today, count: 1 },
  });
  const release = () =>
    prisma.companionUsage
      .updateMany({ where: { id: row.id, count: { gt: 0 } }, data: { count: { decrement: 1 } } })
      .catch((error) => console.error("Release quota error:", error));
  if (!unlimited && row.count > rules.dailyLimit(companion)) {
    await release();
    throw new HttpError(429, "Trợ thủ đã dùng hết lượt hỏi hôm nay. Hãy tăng sao hoặc cường hóa để hỏi tiếp.", { code: QUOTA_CODE });
  }
  return { companion, release };
}

module.exports = { quotaDays, usageOf, reserveQuestion };
