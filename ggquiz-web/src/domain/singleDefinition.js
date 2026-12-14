/** Chế độ 1:1: mỗi thẻ chỉ còn một định nghĩa đã chọn, dùng khi chưa mở khóa chế độ 1:N. */
import { definitionImagesOf, definitionsOf } from "./cardLanguages.js";

export function limitToDefinition(cards, targets, index) {
  return {
    targets: [targets[index]],
    cards: cards.map((card) => {
      const definition = definitionsOf(card)[index] || "";
      const image = definitionImagesOf(card)[index] || "";
      return { ...card, definition, definitions: [definition], image, definitionImages: [image] };
    }),
  };
}
