/** Đội hình từng đợt quái và cỗ bài từ vựng cấp cho chúng. */
import { BOSS_EVERY } from "./config.js";

export const isBossWave = (wave) => wave % BOSS_EVERY === 0;

/** Danh sách loại quái của một đợt, theo thứ tự xuất hiện. */
export function planWave(wave, difficulty) {
  if (isBossWave(wave)) {
    return ["boss", ...Array.from({ length: difficulty.escorts }, (_, i) => (i % 2 ? "swift" : "scout"))];
  }
  const count = difficulty.baseCount + Math.floor((wave - 1) * difficulty.growth);
  return Array.from({ length: count }, (_, i) => {
    if (wave >= 3 && i % 4 === 3) return "armored";
    if (wave >= 2 && i % 3 === 2) return "swift";
    return "scout";
  });
}

export function shuffle(items, random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Rút mục tiêu theo vòng xáo trộn: mọi thẻ đều xuất hiện trước khi lặp lại.
 * `busy`: id thẻ đang nằm trên sân, tránh hai con cùng một đề.
 */
export function createDeck(entries, random = Math.random) {
  let queue = [];
  return {
    draw(busy = new Set()) {
      if (!queue.length) queue = shuffle(entries, random);
      const index = queue.findIndex((entry) => !busy.has(entry.id));
      if (index >= 0) return queue.splice(index, 1)[0];
      // Mọi thẻ còn trong vòng đều đang trên sân: lấy thẻ rảnh bất kỳ, hết thẻ rảnh thì đành trùng
      const free = shuffle(entries, random).find((entry) => !busy.has(entry.id));
      return free || queue.shift();
    },
  };
}
