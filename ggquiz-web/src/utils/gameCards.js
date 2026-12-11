// Dữ liệu cho các trò chơi: lọc thẻ, xáo, chia đợt, nhận diện ngôn ngữ và so đáp án.
import { definitionsOf, practiceDefinition } from "../domain/cardLanguages";

const clean = (value) => String(value ?? "").normalize("NFC").replace(/\s+/g, " ").trim();

/**
 * Thẻ chơi được phải có thuật ngữ và có định nghĩa (chữ hoặc ảnh).
 * `choice`: chơi theo một cột định nghĩa, hoặc tất cả (mỗi ngôn ngữ một dòng).
 */
export function prepareCards(cards, targets = [""], choice = 0) {
  return (cards || [])
    .map((card) => ({
      id: card.id,
      term: clean(card.term),
      definition: practiceDefinition({ definitions: definitionsOf(card).map(clean) }, targets, choice),
      image: card.image || card.termImage || "",
    }))
    .filter((card) => card.term && (card.definition || card.image));
}

export function shuffle(items) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Chia thẻ thành các đợt. Bộ ít thẻ thì lặp lại cả bộ qua `repeat` đợt (xáo lại mỗi đợt);
 * bộ nhiều thẻ thì mỗi thẻ xuất hiện một lần.
 */
export function buildWaves(cards, { size = 6, repeat = 3, max = 10 } = {}) {
  if (cards.length <= size) return Array.from({ length: repeat }, () => shuffle(cards));
  const deck = shuffle(cards);
  const per = Math.min(max, Math.max(size, Math.ceil(deck.length / 6)));
  const waves = [];
  for (let i = 0; i < deck.length; i += per) waves.push(deck.slice(i, i + per));
  // Đợt cuối quá ít thì bù thêm thẻ đã gặp cho đủ nhịp
  const last = waves[waves.length - 1];
  if (last.length < 3) last.push(...shuffle(deck.slice(0, deck.length - last.length)).slice(0, 3 - last.length));
  return waves;
}

/* ---------- So đáp án ---------- */

// "(n) trường học", "school (n)": chú thích trong ngoặc không phải phần phải gõ/đọc
const TAGS = /\s*[([（【][^)\]）】]*[)\]）】]\s*/g;
export const stripTags = (term) => term.replace(TAGS, " ").replace(/\s+/g, " ").trim() || term;

// Tiếng viết liền hoặc ngắt chữ tùy ý: so không tính khoảng trắng
const NO_SPACE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;
const compact = (value) => value.replace(/ /g, "");

export function normalizeAnswer(text) {
  return String(text || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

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

/** Các cách trả lời được chấp nhận: bỏ chú thích; thuật ngữ liệt kê nhiều từ thì nhận từng từ. */
export function answerForms(term) {
  const base = stripTags(term);
  const forms = [base, ...alternatives(base), term].map(normalizeAnswer).filter(Boolean);
  // Thuật ngữ chỉ gồm ký hiệu (vd "%", "+") thì phải gõ đúng nguyên văn
  return forms.length ? [...new Set(forms)] : [term.trim()];
}

/* Bộ gõ Telex còn bật khi gõ từ không phải tiếng Việt: "school" hiện thành "schôl".
   Tách chữ có dấu về lại chuỗi phím rồi so với đáp án. */
const TONE_KEYS = { "́": "s", "̀": "f", "̉": "r", "̃": "x", "̣": "j" };
const HORN = "̛";

function telexKeys(value, wMakesU) {
  const base = [];
  const extras = []; // phím bỏ dấu: gõ được ở bất kỳ chỗ nào sau chữ nó bám vào
  for (const char of value) {
    if (char === "đ") {
      base.push("d");
      extras.push({ key: "d", after: base.length - 1 });
      continue;
    }
    const [letter, ...marks] = char.normalize("NFD");
    // Phím "w" đứng một mình cũng ra chữ "ư"
    const fromW = wMakesU && letter === "u" && marks.includes(HORN);
    base.push(fromW ? "w" : letter);
    for (const mark of marks) {
      if (fromW && mark === HORN) continue;
      const key = mark === "̂" ? letter : mark === HORN || mark === "̆" ? "w" : TONE_KEYS[mark];
      if (key) extras.push({ key, after: base.length - 1 });
    }
  }
  return { base, extras };
}

function interleaves({ base, extras }, target, whole) {
  const all = (1 << extras.length) - 1;
  const walk = (i, j, used) => {
    if (i === base.length && used === all) return !whole || j === target.length;
    if (j >= target.length) return false;
    if (i < base.length && base[i] === target[j] && walk(i + 1, j + 1, used)) return true;
    return extras.some(
      (extra, k) => !(used & (1 << k)) && extra.after < i && extra.key === target[j] && walk(i, j + 1, used | (1 << k))
    );
  };
  return walk(0, 0, 0);
}

/** Số phím đã gõ nếu chữ đang hiện là kết quả Telex của (phần đầu) `form`, ngược lại 0. */
function telexMatch(typed, form, whole) {
  if (!/^[a-z0-9 ]+$/.test(form) || !/[^ -~]/.test(typed)) return 0;
  const value = typed.normalize("NFC").toLowerCase();
  for (const wMakesU of [false, true]) {
    const keys = telexKeys(value, wMakesU);
    if (keys.extras.length <= 12 && interleaves(keys, form, whole)) return keys.base.length + keys.extras.length;
  }
  return 0;
}

export function isAnswer(typed, forms) {
  const value = normalizeAnswer(typed) || String(typed).trim();
  if (!value) return false;
  return forms.some(
    (form) =>
      form === value || (NO_SPACE.test(form) && compact(form) === compact(value)) || telexMatch(value, form, true) > 0
  );
}

// Phụ âm cuối và nguyên âm ghép của chữ Hàn, tách ra để chữ đang gõ dở vẫn khớp phần đầu đáp án
const HANGUL_PARTS = {
  ᆨ: "ᄀ", ᆩ: "ᄁ", ᆪ: "ᄀᄉ", ᆫ: "ᄂ", ᆬ: "ᄂᄌ", ᆭ: "ᄂᄒ", ᆮ: "ᄃ", ᆯ: "ᄅ", ᆰ: "ᄅᄀ", ᆱ: "ᄅᄆ", ᆲ: "ᄅᄇ",
  ᆳ: "ᄅᄉ", ᆴ: "ᄅᄐ", ᆵ: "ᄅᄑ", ᆶ: "ᄅᄒ", ᆷ: "ᄆ", ᆸ: "ᄇ", ᆹ: "ᄇᄉ", ᆺ: "ᄉ", ᆻ: "ᄊ", ᆼ: "ᄋ", ᆽ: "ᄌ",
  ᆾ: "ᄎ", ᆿ: "ᄏ", ᇀ: "ᄐ", ᇁ: "ᄑ", ᇂ: "ᄒ",
  ᅪ: "ᅩᅡ", ᅫ: "ᅩᅢ", ᅬ: "ᅩᅵ", ᅯ: "ᅮᅥ", ᅰ: "ᅮᅦ", ᅱ: "ᅮᅵ", ᅴ: "ᅳᅵ",
};

/** Dạng "bỏ dấu" để theo dõi người chơi đang gõ tới đâu (bộ gõ Telex/VNI/Hangul ghép chữ dần). */
function foldTyping(text) {
  return String(text || "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[̀-゙゚ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[ᅪ-ᇂ]/g, (char) => HANGUL_PARTS[char] || char)
    .replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/^ /, "");
}

/** Tỉ lệ 0..1 đã gõ được nếu đang đi đúng hướng tới một đáp án, ngược lại null. */
export function typingProgress(typed, forms) {
  let best = null;
  for (const form of forms) {
    let target = foldTyping(form);
    let current = foldTyping(typed);
    if (NO_SPACE.test(form)) {
      target = compact(target);
      current = compact(current);
    }
    if (current && target.startsWith(current)) {
      best = Math.max(best ?? 0, current.length / target.length);
      continue;
    }
    const keys = telexMatch(String(typed).replace(/^\s+/, ""), form, false);
    if (keys) best = Math.max(best ?? 0, keys / form.length);
  }
  return best;
}

/* ---------- Nhận giọng nói ---------- */

const toHiragana = (value) =>
  value.replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));

function speechKey(text) {
  const value = toHiragana(normalizeAnswer(text));
  return NO_SPACE.test(value) ? compact(value) : value;
}

function similarity(a, b) {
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

/** Câu vừa nghe được có chứa thuật ngữ không (từ dài được sai lệch nhẹ). */
export function heardTerm(transcript, term) {
  const heard = speechKey(transcript);
  if (!heard) return false;
  return answerForms(term)
    .map(speechKey)
    .some((target) => {
      if (!target) return false;
      if (heard === target) return true;
      if (NO_SPACE.test(target)) return heard.includes(target);
      if (` ${heard} `.includes(` ${target} `)) return true;
      if (target.length < 5) return false;
      const words = heard.split(" ");
      const size = target.split(" ").length;
      for (let i = 0; i + size <= words.length; i += 1) {
        if (similarity(words.slice(i, i + size).join(" "), target) >= 0.8) return true;
      }
      return false;
    });
}

/** Gợi ý khi bí: chữ cái đầu (tiếng Hàn: phụ âm đầu) và số chữ. */
export function speakingHint(term) {
  const base = stripTags(term).split(/[/;,]/)[0].trim();
  const letters = [...base.replace(/[^\p{L}\p{N}]/gu, "")].length;
  if (letters <= 1) return "Từ chỉ có 1 chữ — hãy bấm Nghe phát âm.";
  let first = base.match(/[\p{L}\p{N}]\p{M}*/u)?.[0] ?? "";
  if (/\p{Script=Hangul}/u.test(first)) first = first.normalize("NFD")[0];
  const words = base.split(/\s+/).length;
  return `Bắt đầu bằng “${first}” · ${letters} chữ${words > 1 ? ` · ${words} từ` : ""}`;
}

/* ---------- Đáp án nhiễu ---------- */

const definitionKey = (card) => normalizeAnswer(card.definition) || card.definition || card.image;
const termKey = (card) => normalizeAnswer(stripTags(card.term)) || card.term;

/** Hai thẻ coi là một đáp án khi trùng thuật ngữ hoặc trùng định nghĩa. */
export const sameAnswer = (a, b) => a.id === b.id || termKey(a) === termKey(b) || definitionKey(a) === definitionKey(b);

/** Đáp án đúng cùng tối đa `count - 1` đáp án nhiễu lấy từ chính học phần. */
export function pickOptions(card, pool, count = 4) {
  const options = [card];
  for (const other of shuffle(pool)) {
    if (options.length >= count) break;
    if (!options.some((chosen) => sameAnswer(chosen, other))) options.push(other);
  }
  return shuffle(options);
}

/* ---------- Nhận diện ngôn ngữ của thuật ngữ ---------- */

const VIETNAMESE_ONLY = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
const SCRIPTS = [
  ["ko", /\p{Script=Hangul}/u],
  ["ja", /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ["han", /\p{Script=Han}/u],
  ["ru", /\p{Script=Cyrillic}/u],
  ["th", /\p{Script=Thai}/u],
  ["ar", /\p{Script=Arabic}/u],
  ["hi", /\p{Script=Devanagari}/u],
];
const LATIN_HINTS = [
  ["fr", /[çœ]|(^|\s)[ldjqn]['’]\p{L}|^(le|les|une|des) \p{L}|^(bonjour|bonsoir|salut|merci|au revoir)(?!\p{L})/iu],
  ["es", /[ñ¿¡]|^(el|los|las|una) \p{L}|^(hola|gracias|adiós|buenos|buenas)(?!\p{L})/iu],
  ["de", /ß|^([Dd]er|[Dd]ie|[Dd]as|[Ee]in|[Ee]ine) \p{Lu}|[äöü]|^([Gg]uten|[Dd]anke)(?!\p{L})/u],
  ["pt", /[ãõ]/i],
];

const hasMarks = (text) => /\p{M}|đ/iu.test(text.normalize("NFD"));

function looksVietnamese(text) {
  const words = text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  return (
    words.length > 0 &&
    words.every((word) =>
      /^(ngh|ng|nh|ch|gh|gi|kh|ph|th|tr|qu|[bcdghklmnpqrstvx])?[aeiouy]{1,3}(ch|ng|nh|[cmnpt])?$/.test(
        word.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d")
      )
    )
  );
}

function clearLanguage(text) {
  const script = SCRIPTS.find(([, pattern]) => pattern.test(text));
  if (script) return script[0];
  if (VIETNAMESE_ONLY.test(text)) return "vi";
  return LATIN_HINTS.find(([, pattern]) => pattern.test(text))?.[0] || null;
}

/**
 * Gán `lang` cho từng thẻ. Mỗi thẻ được xét riêng (một học phần có thể trộn nhiều thứ tiếng);
 * từ không có dấu hiệu rõ thì nhìn vào số đông của cả bộ. `override` ép một ngôn ngữ.
 */
export function withLanguages(cards, override) {
  if (override && override !== "auto") return cards.map((card) => ({ ...card, lang: override }));
  const terms = cards.map((card) => stripTags(card.term));
  const clear = terms.map(clearLanguage);
  const votes = {};
  terms.forEach((term, i) => {
    const lang = clear[i] || (hasMarks(term) && looksVietnamese(term) ? "vi" : null);
    if (lang) votes[lang] = (votes[lang] || 0) + 1;
  });
  const [hint, count = 0] =
    ["vi", "fr", "es", "de", "pt"]
      .filter((lang) => votes[lang])
      .map((lang) => [lang, votes[lang]])
      .sort((a, b) => b[1] - a[1])[0] || [];
  const share = count / (cards.length || 1);

  return cards.map((card, i) => {
    const term = terms[i];
    let lang = clear[i];
    if (lang === "han") lang = votes.ja ? "ja" : "zh";
    // "la", "un" chung cho Pháp và Tây Ban Nha: theo thứ tiếng đã thấy rõ trong bộ thẻ
    if (!lang && (hint === "fr" || hint === "es") && /^(la|un) \p{L}/iu.test(term)) lang = hint;
    if (!lang) {
      if (hint && hint !== "vi" && share >= 0.4) lang = hint;
      else if (looksVietnamese(term) && (hasMarks(term) || (hint === "vi" && share > 0.5))) lang = "vi";
      else lang = "en";
    }
    return { ...card, lang };
  });
}
