/** Xấp bài của một thẻ từ vựng: một lá thuật ngữ và mỗi định nghĩa một lá (hàm thuần túy). */
import { MAX_TARGET_LANGUAGES, definitionImagesOf, definitionsOf } from "./cardLanguages";

// Chỉ tách những nhãn từ loại quen thuộc; ngoặc khác (giải thích nghĩa) giữ nguyên trong nội dung
const TAG =
  "n|v|vi|vt|adj|adv|pron|prep|conj|interj|det|num|art|phr|phr\\.? ?v|idiom|noun|verb|adjective|adverb|pronoun|preposition|conjunction|phrase|danh từ|động từ|tính từ|trạng từ|đại từ|giới từ|liên từ|thán từ|cụm từ|thành ngữ";
const TAGS = `(?:${TAG})\\.?(?:\\s*[,/&]\\s*(?:${TAG})\\.?)*`;
const LEADING_TAG = new RegExp(`^[(\\[（]\\s*(${TAGS})\\s*[)\\]）]\\s*`, "iu");
const TRAILING_TAG = new RegExp(`\\s*[(\\[（]\\s*(${TAGS})\\s*[)\\]）]$`, "iu");

/** "(n) gia đình" -> { text: "gia đình", partOfSpeech: "n" } */
export function splitPartOfSpeech(value) {
  const source = String(value || "").trim();
  const match = source.match(LEADING_TAG) || source.match(TRAILING_TAG);
  if (!match) return { text: source, partOfSpeech: "" };
  const text = (source.slice(0, match.index) + source.slice(match.index + match[0].length)).trim();
  // Thẻ chỉ ghi "(n)" thì giữ nguyên, không để lá bài trống
  return text ? { text, partOfSpeech: match[1] } : { text: source, partOfSpeech: "" };
}

/**
 * Các lá theo thứ tự từ trên xuống. `number` cố định theo vai trò (1 = thuật ngữ,
 * 2..5 = định nghĩa) nên phím số không đổi khi đặt định nghĩa lên trên.
 */
export function handOf(card, { sourceLanguage, targets, frontFace }) {
  const definitions = definitionsOf(card);
  const term = { role: "term", number: 1, index: 0, code: sourceLanguage, image: "", ...splitPartOfSpeech(card.term) };
  const meanings = targets.slice(0, MAX_TARGET_LANGUAGES).map((code, index) => ({
    role: "definition",
    number: index + 2,
    index,
    code,
    image: "",
    ...splitPartOfSpeech(definitions[index]),
  }));
  const hand = frontFace === "definition" ? [...meanings, term] : [term, ...meanings];

  // Có ảnh ở định nghĩa 2–4, hoặc đủ cả ảnh thuật ngữ lẫn định nghĩa 1: lá nào giữ ảnh của lá ấy.
  // Còn chỉ có một ảnh ở thuật ngữ hoặc định nghĩa 1 (dữ liệu cũ) thì đặt ở lá trên cùng.
  const images = definitionImagesOf(card);
  const ownImages = meanings.slice(1).some((_, i) => images[i + 1]);
  if (ownImages || (card.termImage && images[0])) {
    term.image = card.termImage || "";
    meanings.forEach((meaning, i) => {
      meaning.image = images[i] || "";
    });
  } else {
    hand[0].image = card.termImage || images[0] || "";
  }
  return hand;
}
