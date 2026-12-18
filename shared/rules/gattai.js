// Gattai: hợp thể đúng 5 Siêu thú hộ mệnh vào 5 vị trí của một siêu robot. Phần luật dùng chung;
// phần đọc yêu cầu / tính chỉ số nằm ở backend, phần lắp ráp hiển thị nằm ở web.

/** Thứ tự vị trí cũng là thứ tự ghép tên và thứ tự trong `fusedFrom` của dạng hợp thể. */
export const GATTAI_SLOTS = ["head", "rightArm", "leftArm", "rightLeg", "leftLeg"];

export const GATTAI_PRICE = 1600;
export const NAME_PREFIX = "Hợp Thể:";

/** Cộng hưởng: thưởng học tập nhiều hơn, hồi năng lượng nhanh hơn, dung lượng lớn hơn tổng 5 thành phần. */
export const RESONANCE = { xp: 1.2, coin: 1.5, regen: 2, capacity: 1.3 };

const words = (name) => String(name || "").trim().split(/\s+/).filter(Boolean);
const keyOf = (word) => word.normalize("NFC").toLocaleLowerCase("vi");

/**
 * "Hợp Thể: Sư Cá Đại Bò Hào": từ đầu của từng tên theo thứ tự vị trí; tên trùng từ đầu
 * ("Huyết Dơi Hầu Cận", "Huyết Dơi Bá Tước") lấy từ kế tiếp chưa dùng; tên hết từ mới thì bỏ qua.
 */
export function gattaiName(names) {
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
