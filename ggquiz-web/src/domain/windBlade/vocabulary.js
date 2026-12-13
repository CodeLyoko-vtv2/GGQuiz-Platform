/**
 * Thẻ + lựa chọn "hiện gì trên đầu địch, gõ gì" -> từ của trận.
 * Trường được gọi bằng khóa "term" hoặc "def:0".."def:3".
 */
import { fieldIndex } from "../bangbang/vocabulary";
import { parseField } from "../valorantListen/cardText";
import { ANY, answerOptions, listenOptions } from "../valorantListen/vocabulary";
import { stripTags } from "../answerText";

export { ANY, answerOptions };
export const promptOptions = listenOptions;

/** Mặc định luyện viết: nhìn định nghĩa 1, gõ thuật ngữ. */
export function normalizeChoice(saved, targets) {
  const prompt = promptOptions(targets).includes(saved?.prompt) ? saved.prompt : "def:0";
  const fallback = prompt === "term" ? "def:0" : "term";
  const answer = answerOptions(targets, prompt).includes(saved?.answer) ? saved.answer : fallback;
  return { prompt, answer };
}

const rawField = (card, key) => (key === "term" ? card.term : card.definitions[fieldIndex(key)]);

/**
 * `cards`: { id, term, definitions[] }; `langOf(cardId, fieldKey)`: mã ngôn ngữ của trường.
 * Trả về { id, prompt: { text, lang }, answers: [{ text, lang }], term: { text, lang }, meaning }.
 */
export function buildWords(cards, targets, choice, langOf) {
  const fields =
    choice.answer === ANY
      ? targets.map((_, index) => `def:${index}`).filter((key) => key !== choice.prompt)
      : [choice.answer];
  const read = (card, key) => ({ lang: langOf(card.id, key), text: stripTags(parseField(rawField(card, key)).text) });
  return cards.flatMap((card) => {
    const prompt = read(card, choice.prompt);
    const answers = fields.map((key) => read(card, key)).filter((answer) => answer.text);
    if (!prompt.text || !answers.length) return [];
    const meaning = targets.map((_, index) => read(card, `def:${index}`).text).filter(Boolean).join(" · ");
    return [{ id: card.id, prompt, answers, term: read(card, "term"), meaning }];
  });
}
