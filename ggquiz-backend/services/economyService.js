// Cửa hàng, điểm danh, túi đồ, mở rương, ấp trứng và vật phẩm trang trí. Mọi lần trừ / cộng đều nằm trong
// một câu lệnh có điều kiện hoặc một giao dịch, nên bấm đúp hay gửi song song không tiêu hay nhận hai lần.
const crypto = require("crypto");
const { Prisma } = require("@prisma/client");
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const companions = require("./companionService");
const { SPECIES, MAX_STARS, hatchPool } = require("../domain/companions");
const shop = require("../domain/shop");
const rules = require("../domain/checkin");
const incubation = require("../domain/incubation");
const cosmetics = require("../domain/cosmetics");
const { dayKey, addDays, startOfDay, DEFAULT_TIME_ZONE } = require("../domain/time");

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
  eggCharms: true,
  eggFreezeDays: true,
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

const presentIncubation = (row, day, frozen) => ({
  id: row.id,
  incubatorId: row.incubatorId,
  tier: row.tier,
  startDay: row.startDay,
  lastCareDay: row.lastCareDay,
  result: row.result,
  refund: row.refund,
  ...incubation.incubationState(row, day, frozen),
});

// Ngày dùng bùa chỉ cần nhớ trong khoảng này (đủ cho trứng lâu nhất và giới hạn mỗi tuần)
const CHARM_MEMORY_DAYS = 60;

/** Ngày sớm nhất cần xét bỏ bê trong các lượt ấp đang dở. */
const earliestAnchor = (rows) => rows.map((row) => row.lastCareDay || row.startDay).sort()[0];

/** Các ngày (giờ Việt Nam) từ `fromDay` có ít nhất một phiên học hợp lệ (StudyActivity). */
async function studyDays(userId, fromDay, client = prisma) {
  const rows = await client.studyActivity.findMany({
    where: { userId, at: { gte: startOfDay(fromDay, DEFAULT_TIME_ZONE) } },
    select: { at: true },
  });
  return new Set(rows.map((row) => dayKey(row.at, DEFAULT_TIME_ZONE)));
}

/** Ngày được đóng băng: ngày có học và ngày đã dùng Bùa Đóng Băng Trứng. */
async function frozenDays(userId, rows, charmDays, client = prisma) {
  if (!rows.length) return new Set(charmDays);
  return new Set([...(await studyDays(userId, earliestAnchor(rows), client)), ...charmDays]);
}

const notifyHatchery = (client, userId, title, body) =>
  client.appNotification.create({ data: { userId, type: "hatchery", title, body } });

/**
 * Xử lý trứng bị bỏ bê quá hạn, trong một giao dịch khóa dòng người dùng: trước hết tự dùng Bùa Đóng Băng
 * Trứng (nếu cứu được), quả nào vẫn hỏng thì ghi là hỏng và hoàn 20% GGCoin đã chăm. Điều kiện trạng thái
 * giữ cho mỗi quả chỉ hỏng và được hoàn một lần.
 */
async function settleNeglected(userId, day) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: userId }, select: { eggCharms: true, eggFreezeDays: true } });
    const rows = await tx.incubation.findMany({ where: { userId, status: "incubating" }, orderBy: { id: "asc" } });
    if (!user || !rows.length) return;
    const study = await studyDays(userId, earliestAnchor(rows), tx);
    const charmDays = [...user.eggFreezeDays];
    let charms = user.eggCharms;
    const frozen = () => new Set([...study, ...charmDays]);

    // Lượt 1: dùng bùa cho quả nào cứu được. Một ngày đã đóng băng thì bảo vệ mọi quả trứng ngày đó.
    const rescued = [];
    for (const row of rows) {
      const state = incubation.incubationState(row, day, frozen());
      if (state.status !== "dead") continue;
      const days = incubation.charmRescue(state.missedDays, charms, charmDays);
      if (!days?.length) continue;
      charmDays.push(...days);
      charms -= days.length;
      rescued.push(...days);
    }
    if (rescued.length) {
      const keepFrom = addDays(day, -CHARM_MEMORY_DAYS);
      await tx.user.update({
        where: { id: userId },
        data: { eggCharms: charms, eggFreezeDays: charmDays.filter((charmDay) => charmDay >= keepFrom).sort() },
      });
      await notifyHatchery(
        tx,
        userId,
        "Bùa Đóng Băng Trứng đã được dùng",
        `Bùa đã đóng băng ngày ${rescued.join(", ")} nên trứng của bạn không bị hỏng. Nhớ ghé chăm trứng nhé!`
      );
    }

    // Lượt 2: quả nào vẫn hỏng với bộ ngày đóng băng cuối cùng thì hỏng hẳn
    for (const row of rows) {
      if (incubation.incubationState(row, day, frozen()).status !== "dead") continue;
      const refund = incubation.spoilRefund(row.careSpent);
      const done = await tx.incubation.updateMany({
        where: { id: row.id, status: "incubating" },
        data: { status: "dead", finishedAt: new Date(), refund },
      });
      if (!done.count) continue;
      if (refund > 0) await tx.user.update({ where: { id: userId }, data: { ggCoin: { increment: refund } } });
      await notifyHatchery(
        tx,
        userId,
        "Một quả trứng đã hỏng",
        refund > 0
          ? `Trứng bị bỏ bê quá lâu nên đã hỏng. Bạn được hoàn ${refund} GGCoin (20% số đã chăm).`
          : "Trứng bị bỏ bê quá lâu nên đã hỏng."
      );
    }
  });
}

/** Lượt ấp đang dở và máy ấp còn dùng được (máy đang ấp vẫn hiện dù đã hết lượt), kèm tình trạng bùa. */
async function hatchery(userId, day, user) {
  const load = () =>
    Promise.all([
      prisma.userIncubator.findMany({ where: { userId }, orderBy: { id: "asc" } }),
      prisma.incubation.findMany({ where: { userId, status: "incubating" }, orderBy: { id: "asc" } }),
    ]);
  let [machines, running] = await load();
  let charm = { held: user.eggCharms, days: user.eggFreezeDays };
  let frozen = await frozenDays(userId, running, charm.days);
  // Có quả quá hạn: dùng bùa hoặc ghi hỏng (kèm hoàn tiền) rồi đọc lại
  if (running.some((row) => incubation.incubationState(row, day, frozen).status === "dead")) {
    await settleNeglected(userId, day);
    const fresh = await requireUser(userId);
    charm = { held: fresh.eggCharms, days: fresh.eggFreezeDays };
    [machines, running] = await load();
    frozen = await frozenDays(userId, running, charm.days);
  }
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
    incubations: [...running, ...lost].map((row) => presentIncubation(row, day, frozen)),
    // Hôm nay đã có phiên học: không trứng nào bị tính bỏ bê hôm nay
    frozenToday: frozen.has(day),
    charms: {
      held: charm.held,
      usedThisWeek: incubation.charmUsedThisWeek(charm.days, day),
      lastUsed: charm.days.at(-1) || null,
    },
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
    hatchery(userId, day, user),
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
      chestOdds: rules.allChestOdds(),
      days: days.map((row) => row.day),
      flames: [...new Set(talks.map((row) => dayKey(row.finishedAt, DEFAULT_TIME_ZONE)))],
    },
    shop: {
      keyPrice: shop.KEY_PRICE,
      incubator: incubation.INCUBATOR,
      eggCharm: incubation.EGG_CHARM,
      eggs: incubation.EGG_ORDER.map((tier) => ({ tier, ...incubation.EGG_TIERS[tier] })),
      games: shop.GAMES.map((id) => ({ id, owned: features.includes(id) })),
      companions: Object.entries(SPECIES).map(([species, info]) => ({
        species,
        name: info.name,
        price: info.price,
        domains: info.domains,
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
 * Mua vật phẩm: "key", "incubator", "egg_charm", "egg_common" / "egg_rare" / "egg_legendary" (kèm số lượng),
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
  } else if (item === "egg_charm") {
    const { price, maxHeld } = incubation.EGG_CHARM;
    await spend(userId, price * quantity, { eggCharms: { increment: quantity } }, { eggCharms: { lte: maxHeld - quantity } }).catch(
      async (error) => {
        const user = await requireUser(userId);
        if (user.eggCharms + quantity > maxHeld) throw new HttpError(409, `Bạn chỉ giữ được tối đa ${maxHeld} Bùa Đóng Băng Trứng`);
        throw error;
      }
    );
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
  const user = await requireUser(userId);
  const state = incubation.incubationState(row, day, await frozenDays(userId, [row], user.eggFreezeDays));
  const blocker = incubation.careBlocker(state);
  if (blocker) throw new HttpError(409, blocker);
  await prisma.$transaction(async (tx) => {
    // Chỉ một lần chăm trong ngày thắng: điều kiện trên số lần đã chăm và ngày chăm gần nhất
    const done = await tx.incubation.updateMany({
      where: { id: row.id, status: "incubating", cared: row.cared, lastCareDay: row.lastCareDay },
      data: { cared: { increment: 1 }, lastCareDay: day, careSpent: { increment: state.careCost } },
    });
    if (!done.count) throw new HttpError(409, CHANGED);
    await spend(userId, state.careCost, {}, {}, tx);
  });
  return overview(userId);
}

/** Nở trứng đã chăm đủ: Siêu thú mới, thêm sao cho loài đã có, hoặc quy đổi GGCoin. */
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
    // Khóa dòng người dùng để hai lần nở cùng lúc không cùng cộng sao cho một Siêu thú
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const singles = await tx.userCompanion.findMany({ where: { userId, NOT: { species: "fusion" } }, orderBy: { stars: "desc" } });
    const owned = new Map();
    for (const item of singles) if (!owned.has(item.species)) owned.set(item.species, item);
    const outcome = incubation.rollHatch(row.tier, hatchPool(row.tier), owned, MAX_STARS, pick);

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
