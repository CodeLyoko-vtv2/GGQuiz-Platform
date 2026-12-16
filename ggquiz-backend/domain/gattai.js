// Gattai: hợp thể đúng 5 Siêu thú hộ mệnh vào 5 vị trí của một siêu robot, rồi tách rời được.
// Hàm thuần túy (kiểm thử: test/gattai.test.js). Web lặp lại phần hiển thị ở ggquiz-web/src/domain/gattai.js.

/** Thứ tự vị trí cũng là thứ tự ghép tên. */
const GATTAI_SLOTS = ["head", "rightArm", "leftArm", "rightLeg", "leftLeg"];
const SLOT_TITLES = {
  head: "Đầu",
  rightArm: "Tay phải",
  leftArm: "Tay trái",
  rightLeg: "Chân phải",
  leftLeg: "Chân trái",
};

const GATTAI_PRICE = 1600;
const NAME_PREFIX = "Hợp Thể:";

/**
 * Cộng hưởng Gattai: thưởng học tập nhiều hơn (XP, GGCoin), hồi năng lượng trò chuyện nhanh hơn
 * và thêm dung lượng trên tổng của 5 thành phần.
 */
const RESONANCE = { xp: 1.2, coin: 1.5, regen: 2, capacity: 1.3 };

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

const words = (name) => String(name || "").trim().split(/\s+/).filter(Boolean);
const keyOf = (word) => word.normalize("NFC").toLocaleLowerCase("vi");

/**
 * Tên chiến thần hợp thể: từ đầu tiên trong tên của từng thành phần, theo thứ tự vị trí.
 * Hai tên cùng từ đầu ("Huyết Dơi Hầu Cận", "Huyết Dơi Bá Tước") thì tên sau lấy từ kế tiếp chưa dùng,
 * nên không lặp chữ: "Hợp Thể: Huyết Dơi ...". Tên hết từ mới thì bỏ qua.
 */
function gattaiName(names) {
  const used = new Set();
  const picked = [];
  for (const name of names) {
    const word = words(name).find((item) => !used.has(keyOf(item)));
    if (!word) continue;
    used.add(keyOf(word));
    picked.push(word);
  }
  return `${NAME_PREFIX} ${picked.join(" ")}`.trim();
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
