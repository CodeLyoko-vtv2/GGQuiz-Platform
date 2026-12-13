/** Chuẩn hóa và đo độ giống giữa câu trả lời của người chơi với đáp án (hàm thuần túy). */

// "(n) trường học", "school (n)": chú thích trong ngoặc không phải phần phải gõ/đọc
const TAGS = /\s*[([（【][^)\]）】]*[)\]）】]\s*/g;
export const stripTags = (term) => term.replace(TAGS, " ").replace(/\s+/g, " ").trim() || term;

// Tiếng viết liền hoặc ngắt chữ tùy ý: so không tính khoảng trắng
export const NO_SPACE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;
export const compact = (value) => value.replace(/ /g, "");

// "color/colour", "big, large" là nhiều đáp án; "km/h" hay "No, thank you." thì không
function alternatives(text) {
  if (/[.!?。！？…]$/.test(text)) return [];
  const usable = (parts) => parts.length > 1 && parts.every((part) => part.length > 1 || NO_SPACE.test(part));
  const slashed = text.split(/\s*[/;；]\s*/);
  const listed = text.split(/\s*[,、，]\s*/);
  return [
    ...(usable(slashed) ? slashed : []),
    ...(usable(listed) && listed.every((part) => !part.includes(" ")) ? listed : []),
  ];
}

/** Các cách viết được chấp nhận của một trường (chưa chuẩn hóa, còn nguyên hoa thường). */
export function answerVariants(term) {
  const base = stripTags(term);
  return [base, ...alternatives(base), term];
}

export function normalizeAnswer(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

const toHiragana = (value) =>
  value.replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));

/** Dạng để so câu nghe được: katakana quy về hiragana, chữ viết liền bỏ khoảng trắng. */
export function speechKey(text) {
  const value = toHiragana(normalizeAnswer(text));
  return NO_SPACE.test(value) ? compact(value) : value;
}

/** Độ giống theo khoảng cách Levenshtein, 0..1. */
export function similarity(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return 1 - row[b.length] / Math.max(a.length, b.length, 1);
}
