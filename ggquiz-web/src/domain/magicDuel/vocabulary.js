/**
 * Thẻ + "cửa" người chơi chọn -> bài của ván. Trường được gọi bằng khóa "term" hoặc "def:0".."def:3":
 * người chơi cầm một trường, mỗi trường còn lại là một Cửa Máy.
 */
import { fieldIndex, fieldKeys } from "../bangbang/vocabulary";
import { stripTags } from "../answerText";

export const seatOptions = (targets) => fieldKeys(targets);

export const normalizeSeat = (saved, targets) => (seatOptions(targets).includes(saved) ? saved : "term");

/** Các Cửa Máy theo chiều kim đồng hồ: mọi trường trừ trường người chơi đang cầm. */
export const foeKeys = (targets, seat) => fieldKeys(targets).filter((key) => key !== seat);

/**
 * `cards`: { id, term, definitions[] }; `langOf(cardId, fieldKey)`: mã ngôn ngữ của trường.
 * Trả về { id, own, prompts, term, meaning } với mỗi mặt chữ là { key, text, lang }.
 */
export function buildWords(cards, targets, seat, langOf) {
  const read = (card, key) => ({
    key,
    lang: langOf(card.id, key),
    text: String((key === "term" ? card.term : card.definitions[fieldIndex(key)]) || "").trim(),
  });
  return cards.flatMap((card) => {
    const own = read(card, seat);
    const prompts = foeKeys(targets, seat)
      .map((key) => read(card, key))
      .filter((prompt) => prompt.text);
    if (!own.text || !prompts.length) return [];
    const term = read(card, "term");
    const meaning = targets.map((_, index) => read(card, `def:${index}`).text).filter(Boolean).join(" · ");
    return [{ id: card.id, own, prompts, term: { ...term, text: stripTags(term.text) }, meaning }];
  });
}
