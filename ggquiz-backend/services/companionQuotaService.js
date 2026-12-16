// Năng lượng trò chuyện của Siêu thú (domain/companionEnergy.js), dùng chung cho chat, biên soạn và hội thoại.
// Mỗi câu trả lời tốn 1 điểm, điểm tự hồi; thêm một trần số câu mỗi ngày (giờ Việt Nam) để giữ chi phí AI.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const rules = require("../domain/companions");
const energy = require("../domain/companionEnergy");
const { dayKey, addDays, DEFAULT_TIME_ZONE } = require("../domain/time");
const { activeCompanion, requireOwn } = require("./companionRoster");

const QUOTA_CODE = "COMPANION_QUOTA";
const SLEEP_CODE = "COMPANION_SLEEP";

/** Ngày giờ Việt Nam, tuần bắt đầu thứ Hai. */
function quotaDays(now = new Date()) {
  const today = dayKey(now, DEFAULT_TIME_ZONE);
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return { today, monday: addDays(today, -weekday) };
}

/** Số câu đã trả lời của từng Siêu thú: Map<id, { today, week }>. */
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

/** Năng lượng để hiển thị. */
const energyOf = (companion, now = new Date()) =>
  energy.energySnapshot(companion, rules.dailyLimit(companion), now, rules.energyFactor(companion));

const sleepError = (companion) => {
  const snapshot = energyOf(companion);
  return new HttpError(
    429,
    `${rules.companionName(companion)} đang ngủ để hồi năng lượng. Khoảng ${Math.max(1, Math.ceil(snapshot.nextInMs / 60000))} phút nữa sẽ tỉnh dậy trò chuyện tiếp.`,
    { code: SLEEP_CODE, wakeInMs: snapshot.nextInMs }
  );
};

/** Tiêu 1 điểm năng lượng; hai yêu cầu song song không tiêu cùng một điểm (so energyAt cũ). */
async function spendOne(companion) {
  let current = companion;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const next = energy.spendEnergy(current, rules.dailyLimit(current), new Date(), rules.energyFactor(current));
    if (!next) throw sleepError(current);
    const done = await prisma.userCompanion.updateMany({
      where: { id: current.id, energyAt: current.energyAt ?? null },
      data: next,
    });
    if (done.count) return;
    current = await prisma.userCompanion.findUnique({ where: { id: current.id } });
    if (!current) throw new HttpError(404, "Không tìm thấy Siêu thú này");
  }
  throw new HttpError(409, "Siêu thú đang bận trả lời câu khác. Hãy thử lại.");
}

/**
 * Giữ chỗ một câu trả lời. Mặc định là Siêu thú đang làm chủ chiến; phòng hội thoại truyền `companionId`
 * của Siêu thú đang gọi. Trả về { companion, release }: `release()` hoàn lại điểm khi câu hỏi không
 * được trả lời. Siêu thú đang Cường hóa không tốn năng lượng.
 */
async function reserveQuestion(userId, { companionId } = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  const companion = companionId ? await requireOwn(userId, companionId) : await activeCompanion(userId);
  const unlimited = rules.isOvercharged(companion);
  const { today } = quotaDays();

  if (!unlimited) await spendOne(companion);
  // Cộng trước rồi mới so, để nhiều yêu cầu song song không vượt trần ngày
  const row = await prisma.companionUsage.upsert({
    where: { companionId_day: { companionId: companion.id, day: today } },
    update: { count: { increment: 1 } },
    create: { companionId: companion.id, day: today, count: 1 },
  });
  const refundEnergy = () =>
    unlimited
      ? null
      : prisma.userCompanion.updateMany({
          where: { id: companion.id, energy: { not: null } },
          data: { energy: { increment: 1 } },
        });
  const release = () =>
    Promise.all([
      prisma.companionUsage.updateMany({ where: { id: row.id, count: { gt: 0 } }, data: { count: { decrement: 1 } } }),
      refundEnergy(),
    ]).catch((error) => console.error("Release quota error:", error));

  if (!unlimited && row.count > energy.dailyCap(rules.dailyLimit(companion))) {
    await release();
    throw new HttpError(
      429,
      "Hôm nay Siêu thú đã trò chuyện rất nhiều. Hãy nghỉ ngơi và quay lại vào ngày mai, hoặc Cường hóa để trò chuyện không giới hạn.",
      { code: QUOTA_CODE }
    );
  }
  return { companion, release };
}

module.exports = { quotaDays, usageOf, energyOf, reserveQuestion, QUOTA_CODE, SLEEP_CODE };
