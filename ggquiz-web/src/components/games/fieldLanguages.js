import { fieldKeys, fieldText } from "../../domain/bangbang/vocabulary";
import { withLanguages } from "../../utils/gameCards";

/** Mã ngôn ngữ của từng trường: theo bộ thẻ đã khai báo, chưa khai báo thì đoán từ chữ. */
export default function languageTable(cards, sourceLanguage, targets) {
  const table = new Map();
  fieldKeys(targets).forEach((key, column) => {
    const declared = column === 0 ? sourceLanguage : targets[column - 1];
    const guessed = withLanguages(
      cards.map((card) => ({ id: card.id, term: fieldText(card, key) })),
      declared || "auto"
    );
    guessed.forEach((item) => table.set(`${item.id}|${key}`, item.lang));
  });
  return (id, key) => table.get(`${id}|${key}`);
}
