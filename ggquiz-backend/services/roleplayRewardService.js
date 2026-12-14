// Kết thúc cuộc hội thoại: tổng kết, thưởng có giới hạn mỗi ngày, ghi buổi học và lưu thành bộ thẻ.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const progress = require("./progressService");
const studySets = require("./studySetService");
const { recordActivity } = require("./achievementService");
const { REWARDS } = require("../domain/rewards");
const { summaryOf, studyItems } = require("../domain/roleplay/rules");
const { SPOKEN } = require("../domain/roleplay/catalog");

// Đang tạo bộ thẻ: giữ chỗ để bấm đúp không sinh hai bộ
const SAVING = 0;

/** Chốt cuộc hội thoại đang mở. Gọi lại lần sau chỉ trả tổng kết, không thưởng thêm. */
async function finish(session, timeZone) {
  const summary = summaryOf(session);
  if (session.status !== "active") return { summary, reward: null };
  const closed = await prisma.roleplaySession.updateMany({
    where: { id: session.id, status: "active", version: session.version },
    data: { status: "finished", finishedAt: new Date(), score: summary.score, completed: summary.counted },
  });
  if (!closed.count) throw new HttpError(409, "Cuộc hội thoại vừa thay đổi ở nơi khác. Hãy thử lại.");
  if (!summary.counted) return { summary, reward: null };

  await recordActivity(session.userId, "roleplay", session.id, timeZone);
  const rule = REWARDS.ROLEPLAY;
  const reward = await progress.safely(() =>
    progress.grant(session.userId, { kind: "ROLEPLAY", refKey: session.id, xp: rule.xp, perDay: rule.perDay })
  );
  return { summary, reward, rewardLimitReached: !reward };
}

/** Lưu các mục đã chọn thành một bộ thẻ riêng tư; mỗi cuộc hội thoại chỉ một bộ. */
async function saveDeck(session, { itemIds, title } = {}) {
  if (session.status !== "finished") throw new HttpError(409, "Hãy kết thúc cuộc hội thoại trước khi lưu");
  if (session.savedSetId === SAVING) throw new HttpError(409, "Bộ thẻ đang được tạo, vui lòng đợi một chút");
  if (session.savedSetId) {
    const existing = await prisma.studySet.findFirst({
      where: { id: session.savedSetId, userId: session.userId },
      select: { id: true },
    });
    if (existing) return { studySetId: existing.id, existed: true };
  }
  const wanted = new Set(Array.isArray(itemIds) ? itemIds.map(Number) : []);
  const items = studyItems(session.turns).filter((item) => wanted.has(item.id));
  if (!items.length) throw new HttpError(400, "Hãy chọn ít nhất một mục để lưu");

  const claimed = await prisma.roleplaySession.updateMany({
    where: { id: session.id, savedSetId: session.savedSetId },
    data: { savedSetId: SAVING },
  });
  if (!claimed.count) throw new HttpError(409, "Bộ thẻ đang được tạo, vui lòng đợi một chút");
  try {
    const set = await studySets.create(session.userId, {
      title: String(title || "").trim().slice(0, 200) || "Từ luyện hội thoại",
      description: "Câu chuẩn và từ vựng từ buổi luyện hội thoại cùng Trợ thủ linh thú.",
      visibility: "private",
      sourceLanguage: SPOKEN[session.language].reply,
      targetLanguages: [session.explainLanguage],
      cards: items.map(({ term, meaning }) => ({ term, definition: meaning, definitions: [meaning] })),
    });
    await prisma.roleplaySession.update({ where: { id: session.id }, data: { savedSetId: set.id } });
    return { studySetId: set.id, existed: false };
  } catch (error) {
    await prisma.roleplaySession.update({ where: { id: session.id }, data: { savedSetId: null } });
    throw error;
  }
}

module.exports = { finish, saveDeck };
