// Gattai: hợp thể đúng 5 Siêu thú hộ mệnh vào 5 vị trí của một siêu robot. Phần hiển thị, lặp lại luật của
// backend (ggquiz-backend/domain/gattai.js; đổi cả hai). Thuần, không import gì (kiểm thử: test/companionPresence.test.js).

/** Thứ tự vị trí cũng là thứ tự ghép tên và thứ tự trong `fusedFrom` của dạng hợp thể. */
export const GATTAI_SLOTS = ["head", "rightArm", "leftArm", "rightLeg", "leftLeg"];

export const GATTAI_PRICE = 1600;
export const RESONANCE = { xp: 1.2, coin: 1.5, regen: 2, capacity: 1.3 };

const words = (name) => String(name || "").trim().split(/\s+/).filter(Boolean);
const keyOf = (word) => word.normalize("NFC").toLocaleLowerCase("vi");

/** "Hợp Thể: Sư Cá Đại Bò Hào": từ đầu của từng tên theo thứ tự vị trí, tên trùng từ đầu lấy từ kế tiếp. */
export function gattaiName(names) {
  const used = new Set();
  const picked = [];
  for (const name of names) {
    const word = words(name).find((item) => !used.has(keyOf(item)));
    if (!word) continue;
    used.add(keyOf(word));
    picked.push(word);
  }
  return `Hợp Thể: ${picked.join(" ")}`.trim();
}

/** Lắp `id` vào `slot`; Siêu thú đã ở vị trí khác thì đổi chỗ cho nhau. Trả về bản mới. */
export function assignSlot(slots, slot, id) {
  const next = { ...slots };
  const from = GATTAI_SLOTS.find((name) => next[name] === id);
  if (from && from !== slot) next[from] = next[slot] ?? null;
  next[slot] = id;
  return next;
}

/** Vị trí trống đầu tiên (theo thứ tự lắp ráp), hoặc null khi đã đủ 5. */
export const nextEmptySlot = (slots) => GATTAI_SLOTS.find((slot) => !slots[slot]) || null;

export const isComplete = (slots) => GATTAI_SLOTS.every((slot) => Boolean(slots[slot]));

/** Lắp nhanh: loài theo thứ tự các vị trí còn trống, giữ các vị trí đã chọn. */
export function autoFill(slots, ids) {
  const next = { ...slots };
  const used = new Set(Object.values(next).filter(Boolean));
  for (const id of ids) {
    if (used.has(id)) continue;
    const slot = nextEmptySlot(next);
    if (!slot) break;
    next[slot] = id;
    used.add(id);
  }
  return next;
}
