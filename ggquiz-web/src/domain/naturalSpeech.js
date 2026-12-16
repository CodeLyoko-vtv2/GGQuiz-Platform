// Bộ so khớp giọng nói đời thường (Natural Speech Matcher), dùng chung cho "Chiến Cơ Huyền Thoại" và trò chuyện
// với Siêu thú. Không đòi phát âm chuẩn như máy: bỏ tiếng đệm ("ờ", "ừm", "uh"), cụm mở đầu ("đáp án là",
// "I think"), mạo từ, dạng viết tắt, số viết bằng chữ số; so theo khóa ngữ âm nên các lỗi quen thuộc của người Việt
// nói tiếng Anh (th/t, sh/s, i/ee, bỏ âm cuối s, ed, r/l...) vẫn được nhận. Thuần, không import ngoài domain
// (kiểm thử: test/naturalSpeech.test.js).
import { NO_SPACE, normalizeAnswer, similarity } from "./answerText.js";

const FILLERS = new Set([
  "uh", "uhh", "uhm", "um", "umm", "er", "erm", "ehm", "ah", "eh", "hmm", "hm", "mm", "mmm",
  "ờ", "ơ", "ừ", "ừm", "ưm", "ừa", "hừm", "ừmm", "à", "ạ", "ầy",
]);
const LEAD_INS =
  /^(?:(?:đáp án|câu trả lời|từ đó) (?:là|đúng là)|em (?:nghĩ|chọn) là|mình (?:nghĩ|chọn) là|tôi (?:nghĩ|chọn) là|là|(?:the |my )?answer is|i think it'?s|i think|i say|it'?s|it is|maybe)\s+/iu;

const CONTRACTIONS = [
  [/\bcan't\b/gi, "cannot"],
  [/\bwon't\b/gi, "will not"],
  [/\bshan't\b/gi, "shall not"],
  [/n't\b/gi, " not"],
  [/\bi'm\b/gi, "i am"],
  [/\b(it|that|what|there|he|she)'s\b/gi, "$1 is"],
  [/'re\b/gi, " are"],
  [/'ll\b/gi, " will"],
  [/'ve\b/gi, " have"],
  [/'d\b/gi, " would"],
];

const NUMBERS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];
const TENS = { 30: "thirty", 40: "forty", 50: "fifty", 60: "sixty", 70: "seventy", 80: "eighty", 90: "ninety", 100: "one hundred" };
const numberWord = (digits) => {
  const value = Number(digits);
  if (value <= 20) return NUMBERS[value];
  if (TENS[value]) return TENS[value];
  if (value < 100) return `${TENS[value - (value % 10)]} ${NUMBERS[value % 10]}`;
  return digits;
};

const ARTICLES = new Set(["a", "an", "the"]);

/**
 * Câu nói đã dọn cho trò chuyện: bỏ tiếng đệm và từ lặp do ngập ngừng ("tôi tôi muốn"), giữ nguyên hoa thường
 * và dấu câu để AI đọc tự nhiên.
 */
export function cleanUtterance(text) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  const kept = [];
  for (const word of words) {
    const bare = word.toLocaleLowerCase().replace(/[^\p{L}]/gu, "");
    if (bare && FILLERS.has(bare)) continue;
    if (kept.length && kept.at(-1).toLocaleLowerCase() === word.toLocaleLowerCase()) continue;
    kept.push(word);
  }
  return kept.join(" ").replace(/^[,.;:\s]+/, "").trim();
}

/** Dạng chuẩn hóa để so: viết thường, mở rộng viết tắt, số thành chữ, bỏ tiếng đệm, cụm mở đầu và mạo từ. */
export function naturalKey(text) {
  let value = String(text || "").normalize("NFKC").replace(/[’‘`´]/g, "'");
  for (const [pattern, replacement] of CONTRACTIONS) value = value.replace(pattern, replacement);
  value = normalizeAnswer(value).replace(/\b\d{1,3}\b/g, numberWord);
  if (NO_SPACE.test(value)) return value.replace(/ /g, "");
  value = value.split(" ").filter((word) => word && !FILLERS.has(word)).join(" ");
  // Bỏ cả chuỗi cụm mở đầu ("ừm, the answer is, i think, ...")
  for (let before = ""; before !== value; ) {
    before = value;
    value = value.replace(LEAD_INS, "");
  }
  const words = value.split(" ").filter(Boolean);
  const content = words.filter((word) => !ARTICLES.has(word));
  return (content.length ? content : words).join(" ");
}

const stripMarks = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");

/**
 * Khóa ngữ âm thô của một từ chữ Latinh: gộp các âm hay bị nói lẫn (th→t, sh/ch→s, ph→f, z→s, r→l, v→b,
 * ee/ea/ie/y→i, oo/ou/ew→u), bỏ phụ âm đôi và đuôi s / es / ed / e, bỏ "k" trong "kn", "b" trong "mb".
 */
export function phoneticWord(word) {
  let value = stripMarks(String(word || "").toLowerCase()).replace(/[^a-z]/g, "");
  if (!value) return "";
  value = value
    .replace(/^kn/, "n")
    .replace(/^wr/, "r")
    .replace(/mb$/, "m")
    .replace(/(?:ies|es|ed|s|e)$/, (end) => (value.length > 3 ? (end === "ies" ? "i" : "") : end))
    .replace(/tch/g, "s")
    .replace(/[cs]h/g, "s")
    .replace(/th/g, "t")
    .replace(/ph/g, "f")
    .replace(/gh/g, "g")
    .replace(/wh/g, "w")
    .replace(/ck|q/g, "k")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/c/g, "k")
    .replace(/x/g, "ks")
    .replace(/z/g, "s")
    .replace(/r/g, "l")
    .replace(/v/g, "b")
    .replace(/d$/, "t")
    .replace(/(?:ee|ea|ie|ei|ey|y)/g, "i")
    .replace(/(?:oo|ou|ew|ue)/g, "u")
    .replace(/(?:oa|ow|oe)/g, "o")
    .replace(/(?:ai|ay)/g, "e")
    .replace(/(.)\1+/g, "$1");
  return value;
}

export const phoneticKey = (text) =>
  NO_SPACE.test(text) ? text : String(text || "").split(" ").map(phoneticWord).filter(Boolean).join(" ");

/** Ngưỡng theo độ dài: từ ngắn dễ nhầm sang từ khác nên khắt khe hơn một chút. */
export function naturalThreshold(form) {
  const length = String(form || "").replace(/ /g, "").length;
  if (length <= 3) return 0.85;
  if (length <= 5) return 0.78;
  return 0.72;
}

/** Độ giống 0..1 của hai cụm đã chuẩn hóa: lấy mức cao hơn giữa so mặt chữ và so ngữ âm. */
export function naturalSimilarity(heard, form) {
  if (!heard || !form) return 0;
  if (heard === form) return 1;
  const written = similarity(heard, form);
  if (NO_SPACE.test(form)) return written;
  const spoken = similarity(phoneticKey(heard), phoneticKey(form));
  return Math.max(written, spoken * 0.97);
}

/**
 * Điểm khớp 0..1 của một câu nghe được với một đáp án (đã naturalKey). Đáp án nằm lẫn trong câu dài hơn
 * ("I think it's an apple") vẫn được, vì dò từng đoạn cùng số từ. Dưới ngưỡng thì 0.
 */
export function naturalScore(heardText, formText) {
  const heard = naturalKey(heardText);
  const form = naturalKey(formText);
  if (!heard || !form) return 0;
  let best = 0;
  if (NO_SPACE.test(form)) {
    if (heard.includes(form)) return 1;
    best = naturalSimilarity(heard, form);
    for (let i = 0; i + form.length <= heard.length; i += 1) {
      best = Math.max(best, naturalSimilarity(heard.slice(i, i + form.length), form));
    }
  } else {
    if (` ${heard} `.includes(` ${form} `)) return 1;
    const words = heard.split(" ");
    const size = form.split(" ").length;
    for (const width of new Set([size, size - 1, size + 1].filter((value) => value > 0))) {
      for (let i = 0; i + width <= words.length; i += 1) {
        best = Math.max(best, naturalSimilarity(words.slice(i, i + width).join(" "), form));
      }
    }
    if (words.length < size) best = Math.max(best, naturalSimilarity(heard, form));
  }
  return best >= naturalThreshold(form) ? best : 0;
}

/** Điểm thô (không cắt theo ngưỡng), để báo "gần đúng rồi" thân thiện khi người chơi nói gần trúng. */
export function closeness(heardText, formText) {
  const heard = naturalKey(heardText);
  const form = naturalKey(formText);
  if (!heard || !form) return 0;
  const words = heard.split(" ");
  const size = form.split(" ").length;
  let best = naturalSimilarity(heard, form);
  for (let i = 0; i + size <= words.length; i += 1) best = Math.max(best, naturalSimilarity(words.slice(i, i + size).join(" "), form));
  return best;
}
