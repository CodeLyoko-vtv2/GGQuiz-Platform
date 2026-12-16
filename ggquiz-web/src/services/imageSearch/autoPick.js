// Tự gắn ảnh cho cả bộ thẻ: mỗi thẻ tìm theo từ khóa AI gợi ý (hoặc thuật ngữ) và kiểu ảnh hợp với nó, lấy ảnh
// chưa dùng ở thẻ khác để bộ thẻ đa dạng. Thẻ đã có ảnh thuật ngữ thì giữ nguyên. Thẻ không tìm được ảnh thì để
// trống: thiếu ảnh không bao giờ làm hỏng việc lưu bộ thẻ.
import { autoQueryOf, pickFresh, readStyle } from "../../domain/imageSearch";
import { searchImages } from "./index";

const PARALLEL = 4;

/**
 * `cards`: thẻ có `term`, tùy chọn `imageQuery`, `imageStyle`, `termImage`. `style`: kiểu ảnh ép cho cả bộ
 * ("all" = để từng thẻ theo gợi ý của AI). Trả về { cards (bỏ imageQuery / imageStyle), filled }.
 */
export async function autoPickImages(cards, { style = "all", onProgress } = {}) {
  const used = new Set(cards.map((card) => card.termImage).filter(Boolean));
  const results = cards.map((card) => {
    const { imageQuery: _query, imageStyle: _style, ...rest } = card;
    return rest;
  });
  const queue = cards.map((card, index) => ({ card, index })).filter(({ card }) => !card.termImage && autoQueryOf(card));
  let done = 0;
  let filled = 0;

  // Tìm song song vài thẻ một lúc; thứ tự gán vẫn theo thứ tự thẻ để tránh hai thẻ cùng nhận một ảnh
  const found = new Array(cards.length);
  const workers = Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
    while (queue.length) {
      const { card, index } = queue.shift();
      const kind = style !== "all" ? style : readStyle(card.imageStyle);
      try {
        found[index] = await searchImages(autoQueryOf(card), { style: kind, limit: 8, perPage: 6 });
      } catch {
        found[index] = [];
      }
      done += 1;
      onProgress?.(done, cards.length);
    }
  });
  await Promise.all(workers);

  found.forEach((list, index) => {
    const url = pickFresh(list, used);
    if (!url) return;
    results[index] = { ...results[index], termImage: url };
    filled += 1;
  });
  return { cards: results, filled };
}
