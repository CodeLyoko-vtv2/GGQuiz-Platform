// Gattai: hợp thể đúng 5 Siêu thú hộ mệnh vào 5 vị trí của một siêu robot, rồi tách rời được.
// Hàm thuần túy (kiểm thử: test/gattai.test.js). Vị trí, giá, hệ số cộng hưởng và cách đặt tên nằm ở
// shared/rules/gattai.js; web thêm phần lắp ráp hiển thị ở ggquiz-web/src/domain/gattai.js.
const { GATTAI_SLOTS, GATTAI_PRICE, RESONANCE, gattaiName } = require("../../shared/rules/gattai.js");

const SLOT_TITLES = {
  head: "Đầu",
  rightArm: "Tay phải",
  leftArm: "Tay trái",
  rightLeg: "Chân phải",
  leftLeg: "Chân trái",
};


/**
 * Đọc yêu cầu hợp thể. Nhận { head, rightArm, ... } hoặc mảng 5 id theo thứ tự vị trí.
 * Trả về { slots } hoặc { error } (thông điệp tiếng Việt).
 */
function readSlots(raw) {
  const source = Array.isArray(raw)
    ? Object.fromEntries(GATTAI_SLOTS.map((slot, index) => [slot, raw[index]]))
    : raw && typeof raw === "object"
      ? raw
      : {};
  const slots = {};
  for (const slot of GATTAI_SLOTS) {
    const id = Number(source[slot]);
    if (!Number.isInteger(id) || id <= 0) {
      return { error: `Hãy chọn Siêu thú cho vị trí ${SLOT_TITLES[slot]}` };
    }
    slots[slot] = id;
  }
  if (new Set(Object.values(slots)).size !== GATTAI_SLOTS.length) {
    return { error: "Mỗi Siêu thú chỉ lắp được vào một vị trí" };
  }
  return { slots };
}

/** Loài theo thứ tự vị trí, để dựng tên và hình (khe nào thiếu thì bỏ). */
function speciesInSlotOrder(slots, partsById) {
  return GATTAI_SLOTS.map((slot) => partsById.get(slots[slot])?.species).filter(Boolean);
}

/**
 * Chỉ số dạng hợp thể từ 5 thành phần: cấp và sao cao nhất, hạn mức trò chuyện là tổng của cả 5
 * nhân hệ số cộng hưởng. `dailyLimit(part)` và `limitOfStars(stars)` lấy từ domain/companions.js.
 */
function gattaiStats(parts, { dailyLimit, limitOfStars }) {
  const stars = Math.max(...parts.map((item) => item.stars));
  const total = Math.round(parts.reduce((sum, item) => sum + dailyLimit(item), 0) * RESONANCE.capacity);
  return {
    level: Math.max(...parts.map((item) => item.level)),
    stars,
    bonusDaily: Math.max(0, total - limitOfStars(stars)),
  };
}

/** Phần thưởng sau cộng hưởng (chỉ áp cho thưởng học tập). */
function resonate({ xp, coin }) {
  return { xp: Math.round(xp * RESONANCE.xp), coin: Math.round(coin * RESONANCE.coin) };
}

const isGattai = (companion) => companion?.species === "fusion" && Boolean(companion.gattaiSlots);

module.exports = {
  GATTAI_SLOTS,
  SLOT_TITLES,
  GATTAI_PRICE,
  RESONANCE,
  readSlots,
  gattaiName,
  speciesInSlotOrder,
  gattaiStats,
  resonate,
  isGattai,
};
