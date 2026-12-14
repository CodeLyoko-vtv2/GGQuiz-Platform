// Cửa hàng, điểm danh, túi đồ, mở rương và ấp trứng. Mọi lần trừ / cộng đều nằm trong một câu lệnh
// có điều kiện hoặc một giao dịch, nên bấm đúp hay gửi song song không tiêu hay nhận hai lần.
const crypto = require("crypto");
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const companions = require("./companionService");
const { SPECIES, STARTER_SPECIES, speciesOf } = require("../domain/companions");
const shop = require("../domain/shop");
const rules = require("../domain/checkin");
const { dayKey, addDays, DEFAULT_TIME_ZONE } = require("../domain/time");

const pick = (n) => crypto.randomInt(n);
const NOT_ENOUGH = "Bạn không đủ GGCoin cho thao tác này";
const CHANGED = "Dữ liệu vừa thay đổi ở nơi khác. Hãy thử lại.";
const ALREADY_CHECKED = "Hôm nay bạn đã điểm danh rồi";

/** "Hôm nay" của điểm danh cố định theo giờ Việt Nam: múi giờ trình duyệt gửi lên đổi được. */
const today = () => dayKey(new Date(), DEFAULT_TIME_ZONE);

const WALLET_SELECT = {
  ggCoin: true,
  keyShards: true,
  companionEggs: true,
  incubators: true,
  unlockedFeatures: true,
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

/** Toàn bộ số dư, vật phẩm, giá cửa hàng và tình trạng điểm danh. */
async function overview(userId) {
  const user = await requireUser(userId);
  const [owned, chests, days, pendingTopUps, talks] = await Promise.all([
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
  ]);
  const day = today();
  const streak = rules.liveStreak(user.checkInStreak, user.lastCheckInDate, day, addDays(day, -1));
  const have = new Set(owned.flatMap(speciesOf));
  const features = user.unlockedFeatures;

  return {
    ggCoin: user.ggCoin,
    keyShards: user.keyShards,
    companionEggs: user.companionEggs,
    incubators: user.incubators,
    unlockedFeatures: features,
    shardsToUnlock: shop.SHARDS_TO_UNLOCK,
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
      shardPrice: shop.SHARD_PRICE,
      incubatorPrice: shop.INCUBATOR_PRICE,
      features: Object.entries(shop.FEATURES).map(([id, item]) => ({
        id,
        price: item.price,
        owned: features.includes(id),
      })),
      companions: Object.entries(SPECIES).map(([species, info]) => ({
        species,
        name: info.name,
        price: info.price,
        owned: have.has(species),
      })),
      packs: Object.keys(shop.VIP_PACKS).map((id) => shop.quotePack(id, features)),
      topUps: shop.TOP_UP_PACKS,
    },
    pendingTopUps,
  };
}

/** Trừ GGCoin và ghi thay đổi trong cùng một câu lệnh có điều kiện. */
async function spend(userId, price, data, extraWhere = {}) {
  const done = await prisma.user.updateMany({
    where: { id: userId, ggCoin: { gte: price }, ...extraWhere },
    data: { ...data, ggCoin: { decrement: price } },
  });
  if (done.count) return;
  const user = await requireUser(userId);
  if (user.ggCoin < price) throw new HttpError(402, NOT_ENOUGH);
  throw new HttpError(409, CHANGED);
}

const notOwned = (feature) => ({ NOT: { unlockedFeatures: { has: feature } } });

/** Mở khóa vĩnh viễn một tính năng bằng GGCoin hoặc Mảnh Chìa Khóa. */
async function unlock(userId, body = {}) {
  const feature = String(body.feature || "");
  if (!Object.hasOwn(shop.FEATURES, feature)) throw new HttpError(400, "Tính năng không hợp lệ");
  const user = await requireUser(userId);
  if (user.unlockedFeatures.includes(feature)) throw new HttpError(409, "Bạn đã mở khóa tính năng này");
  const data = { unlockedFeatures: { push: feature } };

  if (body.method === "shards") {
    const done = await prisma.user.updateMany({
      where: { id: userId, keyShards: { gte: shop.SHARDS_TO_UNLOCK }, ...notOwned(feature) },
      data: { ...data, keyShards: { decrement: shop.SHARDS_TO_UNLOCK } },
    });
    if (!done.count) throw new HttpError(402, `Cần đủ ${shop.SHARDS_TO_UNLOCK} Mảnh Chìa Khóa`);
  } else {
    await spend(userId, shop.FEATURES[feature].price, data, notOwned(feature));
  }
  return overview(userId);
}

/** Mua vật phẩm: "shard", "incubator" (kèm số lượng) hoặc một gói VIP. */
async function buy(userId, body = {}) {
  const item = String(body.item || "");
  const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > shop.MAX_QUANTITY) {
    throw new HttpError(400, "Số lượng không hợp lệ");
  }

  if (item === "shard") {
    await spend(userId, shop.SHARD_PRICE * quantity, { keyShards: { increment: quantity } });
  } else if (item === "incubator") {
    await spend(userId, shop.INCUBATOR_PRICE * quantity, { incubators: { increment: quantity } });
  } else if (Object.hasOwn(shop.VIP_PACKS, item)) {
    const user = await requireUser(userId);
    const quote = shop.quotePack(item, user.unlockedFeatures);
    if (quote.owned) throw new HttpError(409, "Bạn đã mua gói này");
    // Người mua thấy giá nào thì trả đúng giá đó
    if (body.price !== undefined && Number(body.price) !== quote.price) {
      throw new HttpError(409, "Giá gói vừa thay đổi. Hãy xem lại rồi mua.");
    }
    const added = [item, ...quote.features.filter((id) => !user.unlockedFeatures.includes(id))];
    await spend(
      userId,
      quote.price,
      {
        unlockedFeatures: { push: added },
        keyShards: { increment: quote.shards },
        incubators: { increment: quote.incubators },
      },
      // Giá tính theo danh sách này, nên nó phải còn nguyên lúc trừ tiền
      { unlockedFeatures: { equals: user.unlockedFeatures } }
    );
  } else {
    throw new HttpError(400, "Vật phẩm không hợp lệ");
  }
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

/* ---------- Trợ thủ từ rương và trứng ---------- */

async function ownedSpecies(tx, userId) {
  const rows = await tx.userCompanion.findMany({ where: { userId } });
  return new Set([STARTER_SPECIES, ...rows.flatMap(speciesOf)]);
}

/** Trao loài `species`; đã có (hoặc không còn loài nào) thì quy đổi thành GGCoin và mảnh khóa. */
async function grantCompanion(tx, userId, species, owned) {
  if (species && !owned.has(species)) {
    await tx.userCompanion.create({ data: { userId, species } });
    return { companion: { species, name: SPECIES[species].name, duplicate: false } };
  }
  const { coin, shards } = rules.DUPLICATE_REWARD;
  await tx.user.update({
    where: { id: userId },
    data: { ggCoin: { increment: coin }, keyShards: { increment: shards } },
  });
  return {
    companion: species ? { species, name: SPECIES[species].name, duplicate: true } : null,
    compensation: { coin, shards },
  };
}

async function openChest(userId, rawId) {
  const id = parseId(rawId, "Mã rương");
  // Tạo sẵn trợ thủ khởi đầu, để trợ thủ trong rương không chiếm chỗ của nó
  await companions.ensureCompanions(userId);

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
    // Cập nhật người dùng trước: khóa dòng này, hai rương mở cùng lúc không trao trùng trợ thủ
    await tx.user.update({
      where: { id: userId },
      data: {
        ggCoin: { increment: rolled.coin },
        keyShards: { increment: rolled.shards },
        companionEggs: { increment: rolled.eggs },
      },
    });
    let extra = {};
    if (chest.kind === "birthday") {
      const owned = await ownedSpecies(tx, userId);
      const missing = Object.keys(SPECIES).filter((species) => !owned.has(species));
      extra = await grantCompanion(tx, userId, missing.length ? missing[pick(missing.length)] : null, owned);
    }
    const summary = { kind: chest.kind, ...rolled, ...extra };
    await tx.userChest.update({ where: { id }, data: { reward: summary } });
    return summary;
  });

  return { loot, overview: await overview(userId) };
}

/* ---------- Ấp trứng ---------- */

async function hatch(userId) {
  await companions.ensureCompanions(userId);
  const loot = await prisma.$transaction(async (tx) => {
    const used = await tx.user.updateMany({
      where: { id: userId, companionEggs: { gte: 1 }, incubators: { gte: 1 } },
      data: { companionEggs: { decrement: 1 }, incubators: { decrement: 1 } },
    });
    if (!used.count) throw new HttpError(402, "Cần 1 Trứng Trợ Thủ và 1 Máy Ấp Trứng");
    const all = Object.keys(SPECIES);
    return grantCompanion(tx, userId, all[pick(all.length)], await ownedSpecies(tx, userId));
  });
  return { loot, overview: await overview(userId) };
}

module.exports = { overview, unlock, buy, checkIn, openChest, hatch };
