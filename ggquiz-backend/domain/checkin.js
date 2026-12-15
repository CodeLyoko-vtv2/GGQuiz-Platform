// Điểm danh, chuỗi ngày liên tiếp và phần thưởng trong rương. Hàm thuần túy (test/checkin.test.js);
// `pick(n)` trả số nguyên ngẫu nhiên từ 0 đến n-1 để có thể thử bằng số định sẵn.
//
// Kinh tế "cày cuốc": điểm danh chỉ cho ít GGCoin, vật phẩm hiếm (Chìa khóa, trứng hiếm) rơi với tỉ lệ thấp.
// Học chăm và có chút may mắn vẫn tích được, còn muốn nhanh thì nạp GGCoin hoặc mua gói VIP.

const DAILY_COIN = 15;
// Chuỗi quay vòng: hết 21 ngày thì các mốc rương bắt đầu lại, chuỗi vẫn đếm tiếp
const CYCLE_DAYS = 21;
const MILESTONES = { 5: "day5", 12: "day12", 21: "day21" };
const CHEST_KINDS = ["day5", "day12", "day21", "birthday"];
const MULTIPLIERS = [1.5, 1.75, 2];

// Tỉ lệ rơi tính trên 1000 lượt
const DROP_RATES = {
  day12: { key: 60 },
  day21: { key: 120, rareEgg: 100 },
  birthday: { key: 150 },
};
const BIRTHDAY_COIN = 100;
const roll = (perMille, pick) => pick(1000) < perMille;

/** Chuỗi mới khi điểm danh; `yesterday` là ngày lịch liền trước ngày đang điểm danh. */
const nextStreak = (streak, lastDay, yesterday) => (lastDay && lastDay === yesterday ? streak + 1 : 1);

/** Chuỗi đang còn hiệu lực để hiển thị: đứt từ trước hôm qua thì là 0. */
const liveStreak = (streak, lastDay, today, yesterday) =>
  lastDay === today || lastDay === yesterday ? streak : 0;

/** Vị trí trong vòng 21 ngày (1..21), 0 khi chưa có chuỗi. */
const cycleDay = (streak) => (streak > 0 ? ((streak - 1) % CYCLE_DAYS) + 1 : 0);

const chestForStreak = (streak) => MILESTONES[cycleDay(streak)] || null;

/** Ngày lịch "YYYY-MM-DD" có phải sinh nhật không. Sinh 29/2 thì năm thường mừng vào 28/2. */
function isBirthday(dateOfBirth, day) {
  if (!dateOfBirth) return false;
  const born = new Date(dateOfBirth).toISOString().slice(5, 10);
  const year = Number(day.slice(0, 4));
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return day.slice(5) === (born === "02-29" && !leap ? "02-28" : born);
}

/**
 * Phần thưởng của một rương: { coin, keys, eggs: { common?, rare? } }. Rương 21 ngày luôn có một quả
 * trứng (thường; hiếm khi may mắn), Rương Sinh Nhật luôn có một quả trứng thường.
 */
function rollChest(kind, pick) {
  if (kind === "birthday") {
    return { coin: BIRTHDAY_COIN, keys: roll(DROP_RATES.birthday.key, pick) ? 1 : 0, eggs: { common: 1 } };
  }
  const coin = Math.round(DAILY_COIN * MULTIPLIERS[pick(MULTIPLIERS.length)]);
  if (kind === "day5") return { coin, keys: 0, eggs: {} };
  if (kind === "day12") return { coin, keys: roll(DROP_RATES.day12.key, pick) ? 1 : 0, eggs: {} };
  const rare = roll(DROP_RATES.day21.rareEgg, pick);
  return {
    coin,
    keys: roll(DROP_RATES.day21.key, pick) ? 1 : 0,
    eggs: rare ? { rare: 1 } : { common: 1 },
  };
}

/**
 * Bảng tỉ lệ rơi công khai của một rương, dựng từ đúng các hằng số rollChest dùng nên luôn khớp.
 * Mỗi dòng: { item: "coin" | "key" | "egg_common" | "egg_rare", chance (0..1), min?, max? }.
 */
function chestOdds(kind) {
  const coinRange = (min, max) => ({ item: "coin", chance: 1, min, max });
  const chance = (perMille) => perMille / 1000;
  if (kind === "birthday") {
    return [
      coinRange(BIRTHDAY_COIN, BIRTHDAY_COIN),
      { item: "egg_common", chance: 1 },
      { item: "key", chance: chance(DROP_RATES.birthday.key) },
    ];
  }
  const coin = coinRange(
    Math.round(DAILY_COIN * Math.min(...MULTIPLIERS)),
    Math.round(DAILY_COIN * Math.max(...MULTIPLIERS))
  );
  if (kind === "day5") return [coin];
  if (kind === "day12") return [coin, { item: "key", chance: chance(DROP_RATES.day12.key) }];
  if (kind === "day21") {
    const rare = chance(DROP_RATES.day21.rareEgg);
    return [
      coin,
      { item: "key", chance: chance(DROP_RATES.day21.key) },
      { item: "egg_rare", chance: rare },
      { item: "egg_common", chance: 1 - rare },
    ];
  }
  return [];
}

/** Tỉ lệ rơi của mọi loại rương: { day5: [...], day12: [...], ... }. */
const allChestOdds = () => Object.fromEntries(CHEST_KINDS.map((kind) => [kind, chestOdds(kind)]));

module.exports = {
  DAILY_COIN,
  CYCLE_DAYS,
  CHEST_KINDS,
  DROP_RATES,
  BIRTHDAY_COIN,
  nextStreak,
  liveStreak,
  cycleDay,
  chestForStreak,
  isBirthday,
  rollChest,
  chestOdds,
  allChestOdds,
};
