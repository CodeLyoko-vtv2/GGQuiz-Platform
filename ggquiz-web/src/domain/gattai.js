// Gattai: hợp thể đúng 5 Siêu thú hộ mệnh vào 5 vị trí của một siêu robot. Phần lắp ráp hiển thị; luật dùng chung
// với backend ở shared/rules/gattai.js. Thuần, không import i18n (kiểm thử: test/companionPresence.test.js).

import { GATTAI_SLOTS } from "../../../shared/rules/gattai.js";

// Luật (vị trí, giá, cộng hưởng, cách đặt tên) nằm ở shared/rules/gattai.js, cùng bản với backend.
export { GATTAI_SLOTS, GATTAI_PRICE, RESONANCE, gattaiName } from "../../../shared/rules/gattai.js";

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
