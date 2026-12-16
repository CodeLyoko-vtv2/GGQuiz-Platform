// Siêu thú hộ mệnh: sở hữu, nâng cấp bằng GGCoin, hợp thể Gattai 5 vị trí và tách rời.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const rules = require("../domain/companions");
const gattai = require("../domain/gattai");
const { ensureCompanions, requireOwn } = require("./companionRoster");
const { usageOf, energyOf } = require("./companionQuotaService");
const { dailyCap } = require("../domain/companionEnergy");

const NOT_ENOUGH = "Bạn không đủ GGCoin cho thao tác này";

function present(companion, usage, partsOf) {
  const overcharged = rules.isOvercharged(companion);
  const isGattai = gattai.isGattai(companion);
  return {
    id: companion.id,
    species: companion.species,
    name: rules.companionName(companion),
    fusedFrom: companion.fusedFrom,
    // Dạng Gattai: siêu thú ở từng vị trí; hợp thể cũ: "legacy" (tách rời dựng lại từ fusedFrom)
    gattai: isGattai
      ? Object.fromEntries(
          gattai.GATTAI_SLOTS.map((slot) => {
            const part = partsOf.get(companion.gattaiSlots[slot]);
            return [slot, part ? { id: part.id, species: part.species, level: part.level, stars: part.stars } : null];
          })
        )
      : companion.species === "fusion"
        ? "legacy"
        : null,
    resonance: isGattai ? gattai.RESONANCE : null,
    domains: rules.domainsOf(companion),
    level: companion.level,
    effectiveLevel: rules.effectiveLevel(companion),
    stars: companion.stars,
    isActive: companion.isActive,
    overchargeExpiresAt: overcharged ? companion.overchargeExpiresAt : null,
    unlimited: overcharged,
    usage,
    energy: energyOf(companion),
    // day: dung lượng năng lượng; cap: số câu trả lời tối đa trong một ngày (chặn chi phí AI)
    limits: { day: rules.dailyLimit(companion), cap: dailyCap(rules.dailyLimit(companion)) },
    nextLevelCost: companion.level < rules.MAX_LEVEL ? rules.levelUpCost(companion.level) : null,
    nextStarCost: companion.stars < rules.MAX_STARS ? rules.starUpCost(companion.stars) : null,
  };
}

/** Toàn bộ dữ liệu cho bảng Siêu thú hộ mệnh. */
async function overview(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { ggCoin: true },
  });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  const owned = await ensureCompanions(userId);
  const usage = await usageOf(owned.map((item) => item.id));
  const parts = await prisma.userCompanion.findMany({ where: { userId, fusedIntoId: { not: null } } });
  const partsOf = new Map(parts.map((item) => [item.id, item]));
  const have = new Set([...owned, ...parts].flatMap(rules.speciesOf));
  return {
    ggCoin: user.ggCoin,
    companions: owned.map((item) => present(item, usage.get(item.id), partsOf)),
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

const CHANGED = "Siêu thú vừa thay đổi ở nơi khác. Hãy thử lại.";

/** Ghi thay đổi chỉ khi Siêu thú còn đúng trạng thái đã tính giá (chống bấm đúp trừ tiền hai lần). */
async function updateIfSame(tx, companion, match, data) {
  const done = await tx.userCompanion.updateMany({ where: { id: companion.id, ...match }, data });
  if (!done.count) throw new HttpError(409, CHANGED);
}

async function buy(userId, species) {
  const info = rules.SPECIES[species];
  if (!info || !info.price) throw new HttpError(400, "Siêu thú này không bán");
  await ensureCompanions(userId);
  await spend(userId, info.price, async (tx) => {
    // Kể cả các Siêu thú đang nằm trong dạng hợp thể
    const owned = await tx.userCompanion.findMany({ where: { userId } });
    if (owned.some((item) => rules.speciesOf(item).includes(species))) {
      throw new HttpError(409, "Bạn đã sở hữu Siêu thú này");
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
  if (companion.level >= rules.MAX_LEVEL) throw new HttpError(400, "Siêu thú đã đạt cấp tối đa");
  const target = Math.min(rules.MAX_LEVEL, companion.level + (times === 10 ? 10 : 1));
  let price = 0;
  for (let level = companion.level; level < target; level += 1) price += rules.levelUpCost(level);
  await spend(userId, price, (tx) => updateIfSame(tx, companion, { level: companion.level }, { level: target }));
  return overview(userId);
}

async function starUp(userId, rawId) {
  const companion = await requireOwn(userId, rawId);
  if (companion.stars >= rules.MAX_STARS) throw new HttpError(400, "Siêu thú đã đạt số sao tối đa");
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

/**
 * Gattai: lắp đúng 5 Siêu thú đang đứng riêng vào đầu, tay phải, tay trái, chân phải, chân trái.
 * Các thành phần không mất đi mà nằm trong dạng hợp thể (fusedIntoId) cho tới khi tách rời.
 */
async function fuse(userId, rawSlots) {
  const { slots, error } = gattai.readSlots(rawSlots);
  if (error) throw new HttpError(400, error);
  const ids = Object.values(slots);
  let fusedId = 0;
  await spend(userId, gattai.GATTAI_PRICE, async (tx) => {
    // Khóa dòng người dùng: hai lần hợp thể song song không dùng chung một Siêu thú
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const parts = await tx.userCompanion.findMany({ where: { id: { in: ids }, userId } });
    if (parts.length !== ids.length) throw new HttpError(404, "Không tìm thấy Siêu thú này");
    if (parts.some((item) => item.fusedIntoId)) throw new HttpError(409, CHANGED);
    if (parts.some((item) => item.species === "fusion")) {
      throw new HttpError(400, "Dạng hợp thể không lắp được vào Gattai. Hãy tách rời nó trước.");
    }
    const byId = new Map(parts.map((item) => [item.id, item]));
    // Giờ Cường hóa còn lại lâu nhất của các thành phần được giữ cho dạng hợp thể
    const expiries = parts.filter((item) => rules.isOvercharged(item)).map((item) => item.overchargeExpiresAt);
    const fused = await tx.userCompanion.create({
      data: {
        userId,
        species: "fusion",
        isActive: false,
        gattaiSlots: slots,
        fusedFrom: gattai.speciesInSlotOrder(slots, byId),
        overchargeExpiresAt: expiries.length ? new Date(Math.max(...expiries)) : null,
        ...rules.fusionStats(parts),
      },
    });
    const moved = await tx.userCompanion.updateMany({
      where: { id: { in: ids }, userId, fusedIntoId: null },
      data: { fusedIntoId: fused.id, isActive: false },
    });
    if (moved.count !== ids.length) throw new HttpError(409, CHANGED);
    // Dạng hợp thể ra trận ngay
    await tx.userCompanion.updateMany({ where: { userId, id: { not: fused.id } }, data: { isActive: false } });
    await tx.userCompanion.update({ where: { id: fused.id }, data: { isActive: true } });
    fusedId = fused.id;
  });
  return { ...(await overview(userId)), fusedId };
}

/**
 * Tách rời: giải phóng dạng hợp thể, 5 Siêu thú trở lại như trước khi hợp thể (cấp, sao, năng lượng của riêng
 * chúng). Siêu thú ở vị trí Đầu làm chủ chiến và nhận nốt thời gian Cường hóa còn lại.
 * Hợp thể cũ (trước Gattai) không còn thành phần: dựng lại từng loài với cấp và sao của dạng hợp thể.
 */
async function separate(userId, rawId) {
  const id = parseId(rawId, "Mã Siêu thú");
  const released = [];
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const fused = await tx.userCompanion.findFirst({ where: { id, userId, fusedIntoId: null } });
    if (!fused) throw new HttpError(404, "Không tìm thấy dạng hợp thể này");
    if (fused.species !== "fusion") throw new HttpError(400, "Siêu thú này không ở dạng hợp thể");
    const overcharge = rules.isOvercharged(fused) ? fused.overchargeExpiresAt : null;
    let lead = null;

    if (gattai.isGattai(fused)) {
      const parts = await tx.userCompanion.findMany({ where: { userId, fusedIntoId: fused.id } });
      await tx.userCompanion.updateMany({ where: { userId, fusedIntoId: fused.id }, data: { fusedIntoId: null } });
      lead = parts.find((item) => item.id === fused.gattaiSlots.head) || parts[0] || null;
      released.push(...parts.map((item) => item.id));
    } else {
      const have = await tx.userCompanion.findMany({ where: { userId, NOT: { id: fused.id } }, select: { species: true, fusedFrom: true } });
      const owned = new Set(have.flatMap(rules.speciesOf));
      for (const species of fused.fusedFrom.filter((item) => rules.SPECIES[item] && !owned.has(item))) {
        const created = await tx.userCompanion.create({
          data: { userId, species, level: fused.level, stars: fused.stars },
        });
        lead ||= created;
        released.push(created.id);
      }
    }
    await tx.userCompanion.delete({ where: { id: fused.id } });
    if (lead) {
      await tx.userCompanion.updateMany({ where: { userId }, data: { isActive: false } });
      await tx.userCompanion.update({
        where: { id: lead.id },
        data: {
          isActive: true,
          ...(overcharge && !(lead.overchargeExpiresAt > overcharge) ? { overchargeExpiresAt: overcharge } : {}),
        },
      });
    }
  });
  return { ...(await overview(userId)), releasedIds: released };
}

module.exports = { ensureCompanions, overview, buy, activate, levelUp, starUp, overcharge, fuse, separate };
