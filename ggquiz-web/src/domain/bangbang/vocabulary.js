/**
 * Từ vựng của trận đấu: thẻ + cấu hình luyện nói -> mục tiêu (đề trên đầu quái, các đáp án phải nói).
 * Trường của thẻ được gọi bằng khóa "term" hoặc "def:0".."def:3".
 */

const clean = (value) => String(value ?? "").normalize("NFC").replace(/\s+/g, " ").trim();

export const SPEAK_MODES = ["one", "any", "sequence"];

/** Các trường của bộ thẻ, theo thứ tự thuật ngữ rồi định nghĩa 1..n. */
export const fieldKeys = (targets) => ["term", ...targets.map((_, index) => `def:${index}`)];

export const fieldIndex = (key) => (key === "term" ? -1 : Number(key.slice(4)));

export function fieldText(card, key) {
  return clean(key === "term" ? card.term : card.definitions[fieldIndex(key)]);
}

const fieldImage = (card, key) => (key === "term" ? card.termImage : card.definitionImages[fieldIndex(key)]) || "";

/** Các định nghĩa nói được khi luyện 1:N (bỏ trường đang hiển thị). */
export const manyFields = (targets, display) => fieldKeys(targets).filter((key) => key !== "term" && key !== display);

/**
 * Sửa cấu hình đã lưu cho khớp bộ thẻ hiện tại.
 * Mặc định: hiện định nghĩa 1, nói thuật ngữ.
 */
export function normalizeSpeech(saved, targets) {
  const keys = fieldKeys(targets);
  const display = keys.includes(saved?.display) ? saved.display : "def:0";
  const canMany = manyFields(targets, display).length >= 2;
  let mode = SPEAK_MODES.includes(saved?.mode) ? saved.mode : "one";
  if (mode !== "one" && !canMany) mode = "one";
  const field = keys.includes(saved?.field) ? saved.field : display === "term" ? "def:0" : "term";
  return { display, mode, field };
}

/**
 * `cards`: { id, term, definitions[], termImage, definitionImages[] }.
 * `langOf(cardId, fieldKey)`: mã ngôn ngữ của trường đó.
 * Trả về mục tiêu chơi được: { id, card, prompt: { text, image }, answers: [{ field, text, lang }] }.
 */
export function buildEntries(cards, targets, speech, langOf) {
  const fields = speech.mode === "one" ? [speech.field] : manyFields(targets, speech.display);
  return cards.flatMap((card) => {
    const text = fieldText(card, speech.display);
    const image = fieldImage(card, speech.display);
    const answers = fields
      .map((field) => ({ field, text: fieldText(card, field), lang: langOf(card.id, field) }))
      .filter((answer) => answer.text);
    if ((!text && !image) || !answers.length) return [];
    return [
      {
        id: card.id,
        card: {
          id: card.id,
          term: clean(card.term),
          definition: card.definitions.map(clean).filter(Boolean).join("\n"),
          lang: langOf(card.id, "term"),
        },
        prompt: { text, image },
        answers,
      },
    ];
  });
}
