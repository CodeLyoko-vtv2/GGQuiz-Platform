// Ấp trứng Siêu thú: bậc trứng, máy ấp có độ bền và vòng chăm sóc hằng ngày. Hàm thuần túy, kiểm thử ở
// test/incubation.test.js. "Ngày" là ngày lịch "YYYY-MM-DD" giờ Việt Nam, giống điểm danh.
//
// Vòng ấp: đặt trứng vào một máy ấp còn lượt (mất một lượt của máy) → mỗi ngày chăm sóc một lần (tốn
// GGCoin) → chăm đủ số ngày của bậc trứng thì nở. Bỏ bê quá MAX_MISSED_DAYS ngày thì trứng hỏng.
//
// Bảo vệ trứng: ngày được "đóng băng" không tính là bỏ bê. Một ngày được đóng băng khi người học có ít nhất
// một phiên học hợp lệ (StudyActivity) hôm đó, hoặc khi một Bùa Đóng Băng Trứng được dùng cho ngày đó
// (tự động, chỉ khi trứng sắp hỏng, tối đa EGG_CHARM.perWeek lần mỗi tuần). Trứng vẫn hỏng thì hoàn lại
// SPOIL_REFUND_RATE số GGCoin đã chi để chăm nó.

const { addDays, weekStartKey } = require("./time");

const DAY_MS = 86400000;

// `days`: số lần chăm sóc (mỗi ngày một lần) để nở; `careCost`: GGCoin mỗi lần chăm.
// `start`: cấp và sao của Siêu thú mới nở; `starBonus`: số sao cộng khi nở trúng loài đã có;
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

// Bùa Đóng Băng Trứng: bán bằng GGCoin, giữ tối đa `maxHeld` lá, mỗi tuần (thứ Hai → Chủ nhật) dùng tối đa `perWeek`
const EGG_CHARM = { price: 250, maxHeld: 4, perWeek: 1 };

// Trứng hỏng: hoàn 20% số GGCoin đã chi để chăm
const SPOIL_REFUND_RATE = 0.2;

const isEggTier = (tier) => Object.hasOwn(EGG_TIERS, tier);

/** Số ngày lịch từ `from` tới `to` (cùng ngày là 0). */
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);


/** Các ngày lịch nằm giữa `from` và `to` (không gồm hai đầu). */
function daysStrictlyBetween(from, to) {
  const days = [];
  for (let gap = 1; gap < daysBetween(from, to); gap += 1) days.push(addDays(from, gap));
  return days;
}

/**
 * Tình trạng một lượt ấp vào ngày `today`. `incubation`: { tier, startDay, cared, lastCareDay, status };
 * `frozen`: tập ngày được đóng băng (đã học hoặc có bùa). Trả về { status: "incubating" | "ready" | "dead" |
 * "hatched", cared, required, caredToday, careCost, lastSafeDay, missedDays, frozenToday } với `lastSafeDay`
 * là ngày cuối cùng còn kịp chăm (tính như thể từ mai không học ngày nào) và `missedDays` là các ngày bỏ bê
 * kể từ lần chăm gần nhất.
 */
function incubationState(incubation, today, frozen = new Set()) {
  const tier = EGG_TIERS[incubation.tier] || EGG_TIERS.common;
  const required = tier.days;
  const cared = incubation.cared || 0;
  const base = {
    cared,
    required,
    careCost: tier.careCost,
    caredToday: false,
    lastSafeDay: null,
    missedDays: [],
    frozenToday: frozen.has(today),
  };
  if (incubation.status === "hatched" || incubation.status === "dead") return { ...base, status: incubation.status };
  if (cared >= required) return { ...base, status: "ready", caredToday: incubation.lastCareDay === today };

  // Mốc tính bỏ bê: lần chăm gần nhất, chưa chăm lần nào thì ngày đặt trứng
  const anchor = incubation.lastCareDay || incubation.startDay;
  const missedDays = daysStrictlyBetween(anchor, today).filter((day) => !frozen.has(day));
  if (missedDays.length > MAX_MISSED_DAYS) return { ...base, status: "dead", missedDays };
  // Hôm nay chỉ thành ngày bỏ bê khi trôi qua mà chưa chăm và chưa được đóng băng
  const todaySafe = today === anchor || frozen.has(today);
  const lastSafeDay = addDays(today, MAX_MISSED_DAYS - missedDays.length + (todaySafe ? 1 : 0));
  return { ...base, status: "incubating", caredToday: incubation.lastCareDay === today, lastSafeDay, missedDays };
}

/**
 * Chọn ngày dùng Bùa Đóng Băng Trứng để cứu một quả trứng sắp hỏng: đủ để số ngày bỏ bê còn lại không vượt
 * MAX_MISSED_DAYS, mỗi tuần không quá EGG_CHARM.perWeek lá (`usedDays`: các ngày đã dùng bùa), không quá
 * `charms` lá. Ưu tiên ngày gần nhất. Trả về danh sách ngày, hoặc null khi không cứu được (thì không dùng lá nào).
 */
function charmRescue(missedDays, charms, usedDays = []) {
  const need = missedDays.length - MAX_MISSED_DAYS;
  if (need <= 0) return [];
  if (need > charms) return null;
  const perWeek = new Map();
  for (const day of usedDays) perWeek.set(weekStartKey(day), (perWeek.get(weekStartKey(day)) || 0) + 1);
  const chosen = [];
  for (const day of [...missedDays].reverse()) {
    if (chosen.length === need) break;
    const week = weekStartKey(day);
    if ((perWeek.get(week) || 0) >= EGG_CHARM.perWeek) continue;
    perWeek.set(week, (perWeek.get(week) || 0) + 1);
    chosen.push(day);
  }
  return chosen.length === need ? chosen.sort() : null;
}

/** Đã dùng bùa trong tuần chứa `today` chưa. */
const charmUsedThisWeek = (usedDays, today) =>
  usedDays.filter((day) => weekStartKey(day) === weekStartKey(today)).length >= EGG_CHARM.perWeek;

/** GGCoin hoàn lại khi trứng hỏng. */
const spoilRefund = (careSpent) => Math.round(Math.max(0, careSpent || 0) * SPOIL_REFUND_RATE);

/** Lý do không chăm được hôm nay, hoặc null nếu chăm được. */
function careBlocker(state) {
  if (state.status === "dead") return "Trứng đã hỏng vì bị bỏ bê quá lâu";
  if (state.status === "ready") return "Trứng đã sẵn sàng nở";
  if (state.status === "hatched") return "Trứng đã nở";
  if (state.caredToday) return "Hôm nay bạn đã chăm sóc quả trứng này rồi";
  return null;
}

/**
 * Kết quả nở. `species`: mọi loài; `owned`: Map<loài, { stars }> các Siêu thú đơn loài người chơi đang có
 * (Siêu thú hợp thể không tính); `pick(n)` trả số nguyên ngẫu nhiên 0..n-1.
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
  EGG_CHARM,
  SPOIL_REFUND_RATE,
  isEggTier,
  daysBetween,
  incubationState,
  charmRescue,
  charmUsedThisWeek,
  spoilRefund,
  careBlocker,
  rollHatch,
};
