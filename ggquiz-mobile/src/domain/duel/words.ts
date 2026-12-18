// Từ vựng cho "Đấu Trường Bài Ma Thuật" bản mobile: thẻ + "cửa" người chơi cầm -> danh sách từ cho luật chơi
// (ggquiz-web/src/domain/magicDuel/engine.js, dùng nguyên). Giống web buildWords: người chơi cầm một trường,
// mỗi trường còn lại là một Cửa Máy đưa ra đề.
import { stripTags } from "../../../../ggquiz-web/src/domain/answerText.js";
import { MAX_CARDS, MIN_CARDS } from "../../../../ggquiz-web/src/domain/magicDuel/config.js";

export type DuelCard = { id: number; term: string; definitions?: string[]; definition?: string };
export type FieldKey = "term" | `def:${number}`;
export type Face = { key: FieldKey; text: string };
export type DuelWord = { id: number; own: Face; prompts: Face[]; term: Face; meaning: string };

export { MAX_CARDS, MIN_CARDS };

export const fieldKeys = (targetCount: number): FieldKey[] => ["term", ...Array.from({ length: Math.max(1, targetCount) }, (_, i) => `def:${i}` as FieldKey)];

const indexOf = (key: FieldKey) => (key === "term" ? -1 : Number(key.slice(4)));
const clean = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim();

export function fieldText(card: DuelCard, key: FieldKey): string {
  if (key === "term") return clean(card.term);
  const i = indexOf(key);
  return clean(card.definitions?.[i] ?? (i === 0 ? card.definition : ""));
}

/** Cửa đã lưu không còn hợp lệ với bộ thẻ này thì về "term". */
export const normalizeSeat = (saved: string | null | undefined, targetCount: number): FieldKey =>
  (fieldKeys(targetCount) as string[]).includes(String(saved)) ? (saved as FieldKey) : "term";

export function buildWords(cards: DuelCard[], targetCount: number, seat: FieldKey): DuelWord[] {
  const foes = fieldKeys(targetCount).filter((key) => key !== seat);
  const face = (card: DuelCard, key: FieldKey): Face => ({ key, text: fieldText(card, key) });
  return cards.flatMap((card) => {
    const own = face(card, seat);
    const prompts = foes.map((key) => face(card, key)).filter((prompt) => prompt.text);
    if (!own.text || !prompts.length) return [];
    const term = face(card, "term");
    const meaning = fieldKeys(targetCount).slice(1).map((key) => fieldText(card, key)).filter(Boolean).join(" · ");
    return [{ id: card.id, own, prompts, term: { ...term, text: stripTags(term.text) as string }, meaning }];
  });
}

/** Cắt đề thành [trước, từ khóa, sau] để tô đậm khi gợi ý: từ dài nhất không phải từ nối. Chữ viết liền thì không tô. */
const STOPWORDS = new Set("a an the of to in on at for and or is are be with that this it as by from một của và các những cái con người được có cho với trong khi để về đến từ hoặc hay là thì mà như này đó".split(" "));
export function splitKeyword(text: string): [string, string, string] {
  let best: { start: number; word: string } | null = null;
  for (const match of text.matchAll(/[\p{L}\p{N}']+/gu)) {
    const word = match[0];
    if (STOPWORDS.has(word.toLowerCase())) continue;
    if (!best || word.length > best.word.length) best = { start: match.index ?? 0, word };
  }
  if (!best) return [text, "", ""];
  return [text.slice(0, best.start), best.word, text.slice(best.start + best.word.length)];
}
