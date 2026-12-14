// Trợ thủ linh thú: sở hữu, nâng cấp bằng GGCoin và dung hợp.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const rules = require("../domain/companions");
const { ensureCompanions, requireOwn } = require("./companionRoster");
const { usageOf } = require("./companionQuotaService");

const NOT_ENOUGH = "Bạn không đủ GGCoin cho thao tác này";

function present(companion, usage) {
  const overcharged = rules.isOvercharged(companion);
  return {
    id: companion.id,
    species: companion.species,
    name: rules.companionName(companion),
    fusedFrom: companion.fusedFrom,
    domains: rules.domainsOf(companion),
    level: companion.level,
    effectiveLevel: rules.effectiveLevel(companion),
    stars: companion.stars,
    isActive: companion.isActive,
    overchargeExpiresAt: overcharged ? companion.overchargeExpiresAt : null,
    unlimited: overcharged,
    usage,
    limits: { day: rules.dailyLimit(companion), week: rules.weeklyLimit(companion) },
    nextLevelCost: companion.level < rules.MAX_LEVEL ? rules.levelUpCost(companion.level) : null,
    nextStarCost: companion.stars < rules.MAX_STARS ? rules.starUpCost(companion.stars) : null,
  };
}

/** Toàn bộ dữ liệu cho bảng Trợ thủ linh thú. */
async function overview(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { ggCoin: true },
  });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  const owned = await ensureCompanions(userId);
  const usage = await usageOf(owned.map((item) => item.id));
  const have = new Set(owned.flatMap(rules.speciesOf));
  return {
    ggCoin: user.ggCoin,
    companions: owned.map((item) => present(item, usage.get(item.id))),
    shop: Object.entries(rules.SPECIES)
      .filter(([species]) => !have.has(species))
      .map(([species, info]) => ({ species, name: info.name, domains: info.domains, price: info.price })),
  };
}

/** Trừ tiền rồi làm việc trong cùng giao dịch: thiếu tiền hoặc việc hỏng thì không mất gì. */
function spend(userId, price, work) {
  return prisma.$transaction(async (tx) => {
    const paid = await tx.user.updateMany({
      where: { id: userId, ggCoin: { gte: price } },
      data: { ggCoin: { decrement: price } },
    });
    if (!paid.count) throw new HttpError(402, NOT_ENOUGH);
    await work(tx);
  });
}

const CHANGED = "Trợ thủ vừa thay đổi ở nơi khác. Hãy thử lại.";

/** Ghi thay đổi chỉ khi trợ thủ còn đúng trạng thái đã tính giá (chống bấm đúp trừ tiền hai lần). */
async function updateIfSame(tx, companion, match, data) {
  const done = await tx.userCompanion.updateMany({ where: { id: companion.id, ...match }, data });
  if (!done.count) throw new HttpError(409, CHANGED);
}

async function buy(userId, species) {
  const info = rules.SPECIES[species];
  if (!info || !info.price) throw new HttpError(400, "Trợ thủ này không bán");
  await ensureCompanions(userId);
  await spend(userId, info.price, async (tx) => {
    const owned = await tx.userCompanion.findMany({ where: { userId } });
    if (owned.some((item) => rules.speciesOf(item).includes(species))) {
      throw new HttpError(409, "Bạn đã sở hữu trợ thủ này");
    }
    await tx.userCompanion.create({ data: { userId, species } });
  });
  return overview(userId);
}

async function activate(userId, rawId) {
  const { id } = await requireOwn(userId, rawId);
  await prisma.$transaction([
    prisma.userCompanion.updateMany({ where: { userId, id: { not: id } }, data: { isActive: false } }),
    prisma.userCompanion.update({ where: { id }, data: { isActive: true } }),
  ]);
  return overview(userId);
}

async function levelUp(userId, rawId, times = 1) {
  const companion = await requireOwn(userId, rawId);
  if (companion.level >= rules.MAX_LEVEL) throw new HttpError(400, "Trợ thủ đã đạt cấp tối đa");
  const target = Math.min(rules.MAX_LEVEL, companion.level + (times === 10 ? 10 : 1));
  let price = 0;
  for (let level = companion.level; level < target; level += 1) price += rules.levelUpCost(level);
  await spend(userId, price, (tx) => updateIfSame(tx, companion, { level: companion.level }, { level: target }));
  return overview(userId);
}

async function starUp(userId, rawId) {
  const companion = await requireOwn(userId, rawId);
  if (companion.stars >= rules.MAX_STARS) throw new HttpError(400, "Trợ thủ đã đạt số sao tối đa");
  await spend(userId, rules.starUpCost(companion.stars), (tx) =>
    updateIfSame(tx, companion, { stars: companion.stars }, { stars: companion.stars + 1 })
  );
  return overview(userId);
}

async function overcharge(userId, rawId, packId) {
  const pack = rules.OVERCHARGE[packId];
  if (!pack) throw new HttpError(400, "Gói cường hóa không hợp lệ");
  const companion = await requireOwn(userId, rawId);
  // Đang quá tải thì nối thêm vào thời hạn còn lại
  const start = rules.isOvercharged(companion) ? companion.overchargeExpiresAt.getTime() : Date.now();
  const overchargeExpiresAt = new Date(start + pack.hours * 3600000);
  await spend(userId, pack.price, (tx) =>
    updateIfSame(tx, companion, { overchargeExpiresAt: companion.overchargeExpiresAt }, { overchargeExpiresAt })
  );
  return overview(userId);
}

/** Gộp từ 2 đến 5 trợ thủ thành một; các thành phần mất đi. */
async function fuse(userId, rawIds) {
  const { min, max, price } = rules.FUSION;
  const ids = [...new Set((Array.isArray(rawIds) ? rawIds : []).map(Number))].filter(Number.isInteger);
  if (ids.length < min || ids.length > max) {
    throw new HttpError(400, `Hãy chọn từ ${min} đến ${max} trợ thủ để dung hợp`);
  }
  let fusedId = 0;
  await spend(userId, price, async (tx) => {
    const parts = await tx.userCompanion.findMany({ where: { id: { in: ids }, userId } });
    if (parts.length !== ids.length) throw new HttpError(404, "Không tìm thấy trợ thủ này");
    // Giờ quá tải còn lại của thành phần lâu nhất được giữ cho trợ thủ mới
    const expiries = parts.filter((item) => rules.isOvercharged(item)).map((item) => item.overchargeExpiresAt);
    const removed = await tx.userCompanion.deleteMany({ where: { id: { in: ids }, userId } });
    if (removed.count !== ids.length) throw new HttpError(409, CHANGED);
    await tx.userCompanion.updateMany({ where: { userId }, data: { isActive: false } });
    const fused = await tx.userCompanion.create({
      data: {
        userId,
        species: "fusion",
        isActive: true,
        overchargeExpiresAt: expiries.length ? new Date(Math.max(...expiries)) : null,
        ...rules.fusionStats(parts),
      },
    });
    fusedId = fused.id;
  });
  return { ...(await overview(userId)), fusedId };
}

module.exports = { ensureCompanions, overview, buy, activate, levelUp, starUp, overcharge, fuse };
