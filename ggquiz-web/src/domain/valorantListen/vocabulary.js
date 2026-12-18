/**
 * Thẻ + lựa chọn "nghe gì, gõ gì" -> mục tiêu của trận. Trường được gọi bằng khóa "term" hoặc "def:0".."def:3".
 */
import { fieldIndex, fieldKeys } from "../bangbang/vocabulary";
import { stripTags } from "../answerText";
import { parseField } from "./cardText";

/** Gõ đúng bất kỳ định nghĩa nào (bộ thẻ 1:N). */
export const ANY = "any";

const definitionKeys = (targets, listen) => fieldKeys(targets).filter((key) => key !== "term" && key !== listen);

export const listenOptions = (targets) => fieldKeys(targets);

export function answerOptions(targets, listen) {
  const keys = fieldKeys(targets);
  return targets.length > 1 && definitionKeys(targets, listen).length ? [...keys, ANY] : keys;
}

/** Sửa lựa chọn đã lưu cho khớp bộ thẻ. Mặc định: nghe thuật ngữ, gõ định nghĩa 1. */
export function normalizeChoice(saved, targets) {
  const listen = listenOptions(targets).includes(saved?.listen) ? saved.listen : "term";
  const fallback = listen === "term" ? "def:0" : "term";
  const answer = answerOptions(targets, listen).includes(saved?.answer) ? saved.answer : fallback;
  return { listen, answer };
}

const rawField = (card, key) => (key === "term" ? card.term : card.definitions[fieldIndex(key)]);

/**
 * `cards`: { id, term, definitions[], termImage, definitionImages[] }.
 * `langOf(cardId, fieldKey)`: mã ngôn ngữ của trường đó.
 * Trả về mục tiêu chơi được: { id, audio, answers: [{ field, text }], face }.
 */
export function buildEntries(cards, targets, choice, langOf) {
  const fields = choice.answer === ANY ? definitionKeys(targets, choice.listen) : [choice.answer];
  const read = (card, key) => {
    const parsed = parseField(rawField(card, key));
    return { field: key, lang: langOf(card.id, key), ...parsed };
  };
  return cards.flatMap((card) => {
    const audio = read(card, choice.listen);
    const answers = fields.map((key) => read(card, key)).filter((answer) => answer.text);
    if (!audio.text || !answers.length) return [];
    const face = {
      term: read(card, "term"),
      definitions: targets.map((_, index) => read(card, `def:${index}`)).filter((definition) => definition.text),
      images: [...new Set([card.termImage, ...card.definitionImages].filter(Boolean))],
    };
    return [{ id: card.id, audio: { ...audio, text: stripTags(audio.text) }, answers, face }];
  });
}
