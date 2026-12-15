// Ấp trứng trợ thủ: bậc trứng, máy ấp có độ bền và vòng chăm sóc hằng ngày. Hàm thuần túy, kiểm thử ở
// test/incubation.test.js. "Ngày" là ngày lịch "YYYY-MM-DD" giờ Việt Nam, giống điểm danh.
//
// Vòng ấp: đặt trứng vào một máy ấp còn lượt (mất một lượt của máy) → mỗi ngày chăm sóc một lần (tốn
// GGCoin) → chăm đủ số ngày của bậc trứng thì nở. Bỏ bê quá MAX_MISSED_DAYS ngày liên tiếp thì trứng hỏng.

const DAY_MS = 86400000;

// `days`: số lần chăm sóc (mỗi ngày một lần) để nở; `careCost`: GGCoin mỗi lần chăm.
// `start`: cấp và sao của trợ thủ mới nở; `starBonus`: số sao cộng khi nở trúng loài đã có;
// `compensation`: GGCoin quy đổi khi loài đó đã đủ sao.
const EGG_TIERS = {
  common: { price: 300, days: 3, careCost: 15, start: { level: 1, stars: 1 }, starBonus: 1, compensation: 120 },
  rare: { price: 900, days: 5, careCost: 30, start: { level: 5, stars: 2 }, starBonus: 1, compensation: 350 },
  legendary: { price: 2400, days: 7, careCost: 60, start: { level: 10, stars: 3 }, starBonus: 2, compensation: 900 },
};
const EGG_ORDER = ["common", "rare", "legendary"];

// Mỗi máy ấp dùng được `uses` lần rồi hỏng
const INCUBATOR = { price: 600, uses: 3 };

// Được bỏ lỡ tối đa 1 ngày; bỏ 2 ngày liền thì trứng hỏng
const MAX_MISSED_DAYS = 1;

const isEggTier = (tier) => Object.hasOwn(EGG_TIERS, tier);

/** Số ngày lịch từ `from` tới `to` (cùng ngày là 0). */
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

const addDays = (key, days) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * Tình trạng một lượt ấp vào ngày `today`. `incubation`: { tier, startDay, cared, lastCareDay, status }.
 * Trả về { status: "incubating" | "ready" | "dead" | "hatched", cared, required, caredToday, careCost,
 * lastSafeDay } với `lastSafeDay` là ngày cuối cùng còn kịp chăm trước khi trứng hỏng.
 */
function incubationState(incubation, today) {
  const tier = EGG_TIERS[incubation.tier] || EGG_TIERS.common;
  const required = tier.days;
  const cared = incubation.cared || 0;
  const base = { cared, required, careCost: tier.careCost, caredToday: false, lastSafeDay: null };
  if (incubation.status === "hatched" || incubation.status === "dead") return { ...base, status: incubation.status };
  if (cared >= required) return { ...base, status: "ready", caredToday: incubation.lastCareDay === today };

  // Mốc tính bỏ bê: lần chăm gần nhất, chưa chăm lần nào thì ngày đặt trứng
  const anchor = incubation.lastCareDay || incubation.startDay;
  const lastSafeDay = addDays(anchor, MAX_MISSED_DAYS + 1);
  if (daysBetween(anchor, today) > MAX_MISSED_DAYS + 1) return { ...base, status: "dead", lastSafeDay };
  return { ...base, status: "incubating", caredToday: incubation.lastCareDay === today, lastSafeDay };
}

/** Lý do không chăm được hôm nay, hoặc null nếu chăm được. */
function careBlocker(state) {
  if (state.status === "dead") return "Trứng đã hỏng vì bị bỏ bê quá lâu";
  if (state.status === "ready") return "Trứng đã sẵn sàng nở";
  if (state.status === "hatched") return "Trứng đã nở";
  if (state.caredToday) return "Hôm nay bạn đã chăm sóc quả trứng này rồi";
  return null;
}

/**
 * Kết quả nở. `species`: mọi loài; `owned`: Map<loài, { stars }> các trợ thủ đơn loài người chơi đang có
 * (trợ thủ hợp thể không tính); `pick(n)` trả số nguyên ngẫu nhiên 0..n-1.
 * Trả về { species, kind: "new" | "stars" | "coin", level?, stars?, addStars?, coin? }.
 */
function rollHatch(tierId, species, owned, maxStars, pick) {
  const tier = EGG_TIERS[tierId];
  const chosen = species[pick(species.length)];
  const mine = owned.get(chosen);
  if (!mine) return { species: chosen, kind: "new", level: tier.start.level, stars: tier.start.stars };
  const addStars = Math.min(tier.starBonus, maxStars - mine.stars);
  if (addStars > 0) return { species: chosen, kind: "stars", addStars };
  return { species: chosen, kind: "coin", coin: tier.compensation };
}

module.exports = {
  EGG_TIERS,
  EGG_ORDER,
  INCUBATOR,
  MAX_MISSED_DAYS,
  isEggTier,
  daysBetween,
  incubationState,
  careBlocker,
  rollHatch,
};
