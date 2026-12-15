// Cửa hàng, điểm danh, túi đồ, mở rương, ấp trứng và vật phẩm trang trí. Mọi lần trừ / cộng đều nằm trong
// một câu lệnh có điều kiện hoặc một giao dịch, nên bấm đúp hay gửi song song không tiêu hay nhận hai lần.
const crypto = require("crypto");
const { Prisma } = require("@prisma/client");
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const companions = require("./companionService");
const { SPECIES, MAX_STARS } = require("../domain/companions");
const shop = require("../domain/shop");
const rules = require("../domain/checkin");
const incubation = require("../domain/incubation");
const cosmetics = require("../domain/cosmetics");
const { dayKey, addDays, DEFAULT_TIME_ZONE } = require("../domain/time");

const pick = (n) => crypto.randomInt(n);
const NOT_ENOUGH = "Bạn không đủ GGCoin cho thao tác này";
const CHANGED = "Dữ liệu vừa thay đổi ở nơi khác. Hãy thử lại.";
const ALREADY_CHECKED = "Hôm nay bạn đã điểm danh rồi";

/** "Hôm nay" của điểm danh và ấp trứng cố định theo giờ Việt Nam: múi giờ trình duyệt gửi lên đổi được. */
const today = () => dayKey(new Date(), DEFAULT_TIME_ZONE);

// Cột trứng của từng bậc
const EGG_COLUMNS = { common: "companionEggs", rare: "rareEggs", legendary: "legendaryEggs" };

const WALLET_SELECT = {
  ggCoin: true,
  keyShards: true,
  gameKeys: true,
  companionEggs: true,
  rareEggs: true,
  legendaryEggs: true,
  incubators: true,
  unlockedFeatures: true,
  cosmetics: true,
  equippedCosmetics: true,
  checkInStreak: true,
  lastCheckInDate: true,
  birthdayClaimedYear: true,
  dateOfBirth: true,
};

async function requireUser(userId, client = prisma) {
  const user = await client.user.findUnique({ where: { id: userId }, select: WALLET_SELECT });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  return user;
}

/**
 * Đổi đồ kiểu cũ trong ví: Mảnh chìa khóa → Chìa khóa (mảnh lẻ hoàn GGCoin), số máy ấp → máy ấp có độ bền.
 * Điều kiện "vẫn còn đúng số cũ" khiến hai lần tải song song chỉ đổi một lần.
 */
async function migrateLegacy(userId, user) {
  if (user.keyShards <= 0 && user.incubators <= 0) return false;
  const { keys, refund } = shop.convertLegacyShards(user.keyShards);
  await prisma.$transaction(async (tx) => {
    const done = await tx.user.updateMany({
      where: { id: userId, keyShards: user.keyShards, incubators: user.incubators },
      data: { keyShards: 0, incubators: 0, gameKeys: { increment: keys }, ggCoin: { increment: refund } },
    });
    if (done.count && user.incubators > 0) {
      await tx.userIncubator.createMany({
        data: Array.from({ length: user.incubators }, () => ({ userId, usesLeft: incubation.INCUBATOR.uses })),
      });
    }
  });
  return true;
}

const presentIncubation = (row, day) => ({
  id: row.id,
  incubatorId: row.incubatorId,
  tier: row.tier,
  startDay: row.startDay,
  lastCareDay: row.lastCareDay,
  result: row.result,
  ...incubation.incubationState(row, day),
});

/** Lượt ấp đang dở và máy ấp còn dùng được (máy đang ấp vẫn hiện dù đã hết lượt). */
async function hatchery(userId, day) {
  const [machines, active] = await Promise.all([
    prisma.userIncubator.findMany({ where: { userId }, orderBy: { id: "asc" } }),
    prisma.incubation.findMany({ where: { userId, status: "incubating" }, orderBy: { id: "asc" } }),
  ]);
  // Trứng bị bỏ bê quá hạn: ghi nhận là hỏng (điều kiện status giữ cho việc này chỉ xảy ra một lần)
  const dead = active.filter((row) => incubation.incubationState(row, day).status === "dead");
  if (dead.length) {
    await prisma.incubation.updateMany({
      where: { id: { in: dead.map((row) => row.id) }, status: "incubating" },
      data: { status: "dead", finishedAt: new Date() },
    });
  }
  const deadIds = new Set(dead.map((row) => row.id));
  const running = active.filter((row) => !deadIds.has(row.id));
  const busy = new Set(running.map((row) => row.incubatorId));
  // Trứng hỏng chưa được dọn vẫn hiện để người chơi biết chuyện gì đã xảy ra
  const lost = await prisma.incubation.findMany({
    where: { userId, status: "dead", result: { equals: Prisma.DbNull } },
    orderBy: { id: "asc" },
  });
  return {
    incubators: machines
      .filter((row) => row.usesLeft > 0 || busy.has(row.id))
      .map((row) => ({ id: row.id, usesLeft: row.usesLeft, busy: busy.has(row.id) })),
    incubations: [...running, ...lost].map((row) => presentIncubation(row, day)),
  };
}

/** Toàn bộ số dư, vật phẩm, giá cửa hàng, tình trạng điểm danh và ấp trứng. */
async function overview(userId) {
  let user = await requireUser(userId);
  if (await migrateLegacy(userId, user)) user = await requireUser(userId);
  const day = today();
  const [owned, chests, days, pendingTopUps, talks, nest, paidOrders] = await Promise.all([
    companions.ensureCompanions(userId),
    prisma.userChest.findMany({
      where: { userId, openedAt: null },
      orderBy: { id: "asc" },
      select: { id: true, kind: true },
    }),
    prisma.checkIn.findMany({ where: { userId }, orderBy: { day: "asc" }, select: { day: true } }),
    prisma.topUpRequest.count({ where: { userId, status: "pending" } }),
    // Ngày có buổi luyện hội thoại hoàn chỉnh: thắp lửa trên Đồng hồ thời không (không tính vào chuỗi điểm danh)
    prisma.roleplaySession.findMany({ where: { userId, completed: true }, select: { finishedAt: true } }),
    hatchery(userId, day),
    prisma.paymentOrder.count({ where: { userId, status: "paid" } }),
  ]);
  const streak = rules.liveStreak(user.checkInStreak, user.lastCheckInDate, day, addDays(day, -1));
  const have = new Set(owned.flatMap((item) => (item.species === "fusion" ? item.fusedFrom : [item.species])));
  const features = shop.ownedFeatures(user.unlockedFeatures);

  return {
    ggCoin: user.ggCoin,
    gameKeys: user.gameKeys,
    eggs: { common: user.companionEggs, rare: user.rareEggs, legendary: user.legendaryEggs },
    // Số máy ấp còn dùng được (để hiện nhanh trên túi đồ)
    incubators: nest.incubators.length,
    hatchery: nest,
    unlockedFeatures: features,
    adFree: shop.hasAdFree(user.unlockedFeatures),
    keysToUnlock: shop.KEYS_PER_GAME,
    cosmetics: { owned: user.cosmetics, equipped: cosmetics.cleanEquipped(user.equippedCosmetics, user.cosmetics) },
    chests,
    checkIn: {
      today: day,
      checkedToday: user.lastCheckInDate === day,
      streak,
      cycleDay: rules.cycleDay(streak),
      dailyCoin: rules.DAILY_COIN,
      days: days.map((row) => row.day),
      flames: [...new Set(talks.map((row) => dayKey(row.finishedAt, DEFAULT_TIME_ZONE)))],
    },
    shop: {
      keyPrice: shop.KEY_PRICE,
      incubator: incubation.INCUBATOR,
      eggs: incubation.EGG_ORDER.map((tier) => ({ tier, ...incubation.EGG_TIERS[tier] })),
      games: shop.GAMES.map((id) => ({ id, owned: features.includes(id) })),
      companions: Object.entries(SPECIES).map(([species, info]) => ({
        species,
        name: info.name,
        price: info.price,
        owned: have.has(species),
      })),
      cosmetics: Object.entries(cosmetics.COSMETICS).map(([id, item]) => ({
        id,
        slot: item.slot,
        price: item.price,
        owned: user.cosmetics.includes(id),
      })),
      packs: Object.keys(shop.VIP_PACKS).map((id) => shop.quotePack(id, features)),
      topUps: shop.TOP_UP_PACKS,
      firstTopUp: paidOrders === 0,
      firstTopUpMultiplier: shop.FIRST_TOP_UP_MULTIPLIER,
    },
    pendingTopUps,
  };
}

/** Trừ GGCoin và ghi thay đổi trong cùng một câu lệnh có điều kiện. */
async function spend(userId, price, data, extraWhere = {}, client = prisma) {
  const done = await client.user.updateMany({
    where: { id: userId, ggCoin: { gte: price }, ...extraWhere },
    data: { ...data, ggCoin: { decrement: price } },
  });
  if (done.count) return;
  const user = await requireUser(userId, client);
  if (user.ggCoin < price) throw new HttpError(402, NOT_ENOUGH);
  throw new HttpError(409, CHANGED);
}

const notOwned = (feature) => ({ NOT: { unlockedFeatures: { has: feature } } });

/** Mở khóa vĩnh viễn một trò chơi bằng Chìa khóa. Cửa hàng không bán đứt trò chơi. */
async function unlock(userId, body = {}) {
  const feature = String(body.feature || "");
  if (!shop.isGame(feature)) throw new HttpError(400, "Trò chơi không hợp lệ");
  const user = await requireUser(userId);
  if (shop.ownedFeatures(user.unlockedFeatures).includes(feature)) throw new HttpError(409, "Bạn đã mở khóa trò chơi này");
  const done = await prisma.user.updateMany({
    where: { id: userId, gameKeys: { gte: shop.KEYS_PER_GAME }, ...notOwned(feature) },
    data: { unlockedFeatures: { push: feature }, gameKeys: { decrement: shop.KEYS_PER_GAME } },
  });
  if (!done.count) throw new HttpError(402, "Bạn cần 1 Chìa khóa để mở trò chơi này");
  return overview(userId);
}

const incubatorRows = (userId, count) =>
  Array.from({ length: count }, () => ({ userId, usesLeft: incubation.INCUBATOR.uses }));

const eggIncrements = (eggs = {}) =>
  Object.fromEntries(Object.entries(eggs).map(([tier, count]) => [EGG_COLUMNS[tier], { increment: count }]));

async function buyPack(userId, item, body) {
  const user = await requireUser(userId);
  const quote = shop.quotePack(item, shop.ownedFeatures(user.unlockedFeatures));
  if (quote.owned) throw new HttpError(409, "Bạn đã mua gói này");
  // Người mua thấy giá nào thì trả đúng giá đó
  if (body.price !== undefined && Number(body.price) !== quote.price) {
    throw new HttpError(409, "Giá gói vừa thay đổi. Hãy xem lại rồi mua.");
  }
  const added = [item, ...quote.features.filter((id) => !user.unlockedFeatures.includes(id))];
  const newCosmetics = quote.cosmetics.filter((id) => !user.cosmetics.includes(id));
  await prisma.$transaction(async (tx) => {
    await spend(
      userId,
      quote.price,
      {
        unlockedFeatures: { push: added },
        gameKeys: { increment: quote.keys },
        ...eggIncrements(quote.eggs),
        ...(newCosmetics.length ? { cosmetics: { push: newCosmetics } } : {}),
      },
      // Giá tính theo danh sách này, nên nó phải còn nguyên lúc trừ tiền
      { unlockedFeatures: { equals: user.unlockedFeatures } },
      tx
    );
    if (quote.incubators) await tx.userIncubator.createMany({ data: incubatorRows(userId, quote.incubators) });
  });
}

/**
 * Mua vật phẩm: "key", "incubator", "egg_common" / "egg_rare" / "egg_legendary" (kèm số lượng),
 * một vật phẩm trang trí hoặc một gói VIP.
 */
async function buy(userId, body = {}) {
  const item = String(body.item || "");
  const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > shop.MAX_QUANTITY) {
    throw new HttpError(400, "Số lượng không hợp lệ");
  }
  const eggTier = item.startsWith("egg_") ? item.slice(4) : null;

  if (item === "key") {
    await spend(userId, shop.KEY_PRICE * quantity, { gameKeys: { increment: quantity } });
  } else if (item === "incubator") {
    await prisma.$transaction(async (tx) => {
      await spend(userId, incubation.INCUBATOR.price * quantity, {}, {}, tx);
      await tx.userIncubator.createMany({ data: incubatorRows(userId, quantity) });
    });
  } else if (eggTier && incubation.isEggTier(eggTier)) {
    await spend(userId, incubation.EGG_TIERS[eggTier].price * quantity, {
      [EGG_COLUMNS[eggTier]]: { increment: quantity },
    });
  } else if (cosmetics.isCosmetic(item)) {
    const price = cosmetics.COSMETICS[item].price;
    if (price === null) throw new HttpError(400, "Vật phẩm này chỉ có trong gói VIP");
    await spend(userId, price, { cosmetics: { push: item } }, { NOT: { cosmetics: { has: item } } }).catch(
      async (error) => {
        const user = await requireUser(userId);
        if (user.cosmetics.includes(item)) throw new HttpError(409, "Bạn đã có vật phẩm này");
        throw error;
      }
    );
  } else if (Object.hasOwn(shop.VIP_PACKS, item)) {
    await buyPack(userId, item, body);
  } else {
    throw new HttpError(400, "Vật phẩm không hợp lệ");
  }
  return overview(userId);
}

/** Mặc (hoặc tháo, `id` rỗng) một vật phẩm trang trí ở ô `slot`. */
async function equipCosmetic(userId, body = {}) {
  const user = await requireUser(userId);
  let next;
  try {
    next = cosmetics.equip(user.equippedCosmetics, user.cosmetics, String(body.slot || ""), body.id || null);
  } catch (error) {
    throw new HttpError(400, error.message);
  }
  await prisma.user.update({ where: { id: userId }, data: { equippedCosmetics: next } });
  return overview(userId);
}

/* ---------- Điểm danh ---------- */

async function checkIn(userId) {
  const day = today();
  const yesterday = addDays(day, -1);

  const result = await prisma.$transaction(async (tx) => {
    const user = await requireUser(userId, tx);
    if (user.lastCheckInDate && user.lastCheckInDate >= day) throw new HttpError(409, ALREADY_CHECKED);
    const streak = rules.nextStreak(user.checkInStreak, user.lastCheckInDate, yesterday);
    const year = Number(day.slice(0, 4));
    const birthday = rules.isBirthday(user.dateOfBirth, day) && user.birthdayClaimedYear !== year;

    const done = await tx.user.updateMany({
      where: { id: userId, lastCheckInDate: user.lastCheckInDate },
      data: {
        lastCheckInDate: day,
        checkInStreak: streak,
        ggCoin: { increment: rules.DAILY_COIN },
        ...(birthday ? { birthdayClaimedYear: year } : {}),
      },
    });
    if (!done.count) throw new HttpError(409, ALREADY_CHECKED);
    await tx.checkIn.create({ data: { userId, day } });

    const chests = [];
    for (const kind of [rules.chestForStreak(streak), birthday ? "birthday" : null].filter(Boolean)) {
      const chest = await tx.userChest.create({ data: { userId, kind } });
      chests.push({ id: chest.id, kind });
    }
    return { coin: rules.DAILY_COIN, streak, birthday, chests };
  });

  return { result, overview: await overview(userId) };
}

async function openChest(userId, rawId) {
  const id = parseId(rawId, "Mã rương");
  // Trả về dưới tên "loot": khóa "reward" là quy ước thưởng XP, web sẽ tự hiện thông báo XP
  const loot = await prisma.$transaction(async (tx) => {
    const chest = await tx.userChest.findFirst({ where: { id, userId } });
    if (!chest) throw new HttpError(404, "Không tìm thấy rương này");
    const claimed = await tx.userChest.updateMany({
      where: { id, openedAt: null },
      data: { openedAt: new Date() },
    });
    if (!claimed.count) throw new HttpError(409, "Rương này đã được mở");

    const rolled = rules.rollChest(chest.kind, pick);
    await tx.user.update({
      where: { id: userId },
      data: { ggCoin: { increment: rolled.coin }, gameKeys: { increment: rolled.keys }, ...eggIncrements(rolled.eggs) },
    });
    const summary = { kind: chest.kind, ...rolled };
    await tx.userChest.update({ where: { id }, data: { reward: summary } });
    return summary;
  });

  return { loot, overview: await overview(userId) };
}

/* ---------- Ấp trứng ---------- */

/** Đặt một quả trứng bậc `tier` vào máy ấp `incubatorId` (mất một lượt của máy). */
async function startIncubation(userId, body = {}) {
  const tier = String(body.tier || "");
  if (!incubation.isEggTier(tier)) throw new HttpError(400, "Bậc trứng không hợp lệ");
  const incubatorId = parseId(body.incubatorId, "Mã máy ấp");
  const column = EGG_COLUMNS[tier];
  await prisma.$transaction(async (tx) => {
    // Khóa dòng người dùng: hai lần đặt trứng song song không dùng chung một máy
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const machine = await tx.userIncubator.findFirst({ where: { id: incubatorId, userId } });
    if (!machine || machine.usesLeft < 1) throw new HttpError(404, "Máy ấp này đã hỏng hoặc không tồn tại");
    if (await tx.incubation.count({ where: { incubatorId, status: "incubating" } })) {
      throw new HttpError(409, "Máy ấp này đang ấp một quả trứng khác");
    }
    const used = await tx.user.updateMany({ where: { id: userId, [column]: { gte: 1 } }, data: { [column]: { decrement: 1 } } });
    if (!used.count) throw new HttpError(402, "Bạn không có trứng bậc này");
    await tx.userIncubator.update({ where: { id: incubatorId }, data: { usesLeft: { decrement: 1 } } });
    await tx.incubation.create({ data: { userId, incubatorId, tier, startDay: today() } });
  });
  return overview(userId);
}

async function requireIncubation(userId, rawId) {
  const row = await prisma.incubation.findFirst({ where: { id: parseId(rawId, "Mã lượt ấp"), userId } });
  if (!row) throw new HttpError(404, "Không tìm thấy quả trứng này");
  return row;
}

/** Chăm sóc trứng hôm nay: tốn GGCoin, tiến thêm một ngày. */
async function care(userId, rawId) {
  const row = await requireIncubation(userId, rawId);
  const day = today();
  const state = incubation.incubationState(row, day);
  const blocker = incubation.careBlocker(state);
  if (blocker) throw new HttpError(409, blocker);
  await prisma.$transaction(async (tx) => {
    // Chỉ một lần chăm trong ngày thắng: điều kiện trên số lần đã chăm và ngày chăm gần nhất
    const done = await tx.incubation.updateMany({
      where: { id: row.id, status: "incubating", cared: row.cared, lastCareDay: row.lastCareDay },
      data: { cared: { increment: 1 }, lastCareDay: day },
    });
    if (!done.count) throw new HttpError(409, CHANGED);
    await spend(userId, state.careCost, {}, {}, tx);
  });
  return overview(userId);
}

/** Nở trứng đã chăm đủ: trợ thủ mới, thêm sao cho loài đã có, hoặc quy đổi GGCoin. */
async function hatch(userId, rawId) {
  const row = await requireIncubation(userId, rawId);
  if (incubation.incubationState(row, today()).status !== "ready") {
    throw new HttpError(409, "Quả trứng này chưa sẵn sàng nở");
  }
  await companions.ensureCompanions(userId);
  const loot = await prisma.$transaction(async (tx) => {
    const claimed = await tx.incubation.updateMany({
      where: { id: row.id, status: "incubating" },
      data: { status: "hatched", finishedAt: new Date() },
    });
    if (!claimed.count) throw new HttpError(409, "Quả trứng này đã nở");
    // Khóa dòng người dùng để hai lần nở cùng lúc không cùng cộng sao cho một trợ thủ
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const singles = await tx.userCompanion.findMany({ where: { userId, NOT: { species: "fusion" } }, orderBy: { stars: "desc" } });
    const owned = new Map();
    for (const item of singles) if (!owned.has(item.species)) owned.set(item.species, item);
    const outcome = incubation.rollHatch(row.tier, Object.keys(SPECIES), owned, MAX_STARS, pick);

    if (outcome.kind === "new") {
      await tx.userCompanion.create({
        data: { userId, species: outcome.species, level: outcome.level, stars: outcome.stars },
      });
    } else if (outcome.kind === "stars") {
      await tx.userCompanion.update({
        where: { id: owned.get(outcome.species).id },
        data: { stars: { increment: outcome.addStars } },
      });
    } else {
      await tx.user.update({ where: { id: userId }, data: { ggCoin: { increment: outcome.coin } } });
    }
    const summary = { tier: row.tier, ...outcome, name: SPECIES[outcome.species].name };
    await tx.incubation.update({ where: { id: row.id }, data: { result: summary } });
    return summary;
  });
  return { loot, overview: await overview(userId) };
}

/** Dọn quả trứng đã hỏng khỏi máy ấp (chỉ để ẩn khỏi danh sách). */
async function discard(userId, rawId) {
  const row = await requireIncubation(userId, rawId);
  if (row.status !== "dead") throw new HttpError(409, "Chỉ dọn được trứng đã hỏng");
  await prisma.incubation.update({ where: { id: row.id }, data: { result: { discarded: true } } });
  return overview(userId);
}

/* ---------- Quyền dùng trò chơi và quảng cáo (máy chủ quyết định, web chỉ hiển thị) ---------- */

/** Kiểm tra quyền chơi một trò bị khóa trước khi web mở nó. */
async function gameAccess(userId, rawFeature) {
  const feature = String(rawFeature || "");
  if (!shop.isGame(feature)) throw new HttpError(400, "Trò chơi không hợp lệ");
  const user = await requireUser(userId);
  if (!shop.ownedFeatures(user.unlockedFeatures).includes(feature)) {
    throw new HttpError(403, "Trò chơi này chưa được mở khóa. Hãy dùng Chìa khóa hoặc gói VIP.");
  }
  return { feature, allowed: true };
}

// Khớp ggquiz-web/src/ads/adConfig.js (AD_PLACEMENTS). "Tổ chức thi" không có quảng cáo.
const AD_PLACEMENTS = ["flashcard-half", "exam-practice", "book-open", "backpack-half"];

/** Có được hiện quảng cáo ở `placement` cho người này không. VIP thì không bao giờ. */
async function adDecision(userId, rawPlacement) {
  const placement = String(rawPlacement || "");
  if (!AD_PLACEMENTS.includes(placement)) return { show: false, reason: "placement" };
  if (!userId) return { show: true, reason: "guest" };
  const user = await requireUser(userId);
  if (shop.hasAdFree(user.unlockedFeatures)) return { show: false, reason: "vip" };
  return { show: true, reason: "free" };
}

module.exports = {
  overview,
  unlock,
  buy,
  equipCosmetic,
  checkIn,
  openChest,
  startIncubation,
  care,
  hatch,
  discard,
  gameAccess,
  adDecision,
  AD_PLACEMENTS,
};
