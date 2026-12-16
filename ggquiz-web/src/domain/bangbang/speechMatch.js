/**
 * So câu nghe được với đáp án của từng kẻ địch (hàm thuần túy). Tiếng viết có khoảng trắng đi qua bộ so khớp
 * giọng nói đời thường dùng chung (domain/naturalSpeech.js); tiếng viết liền (Nhật, Trung, Hàn) so theo mặt chữ.
 */
import { NO_SPACE, similarity, speechKey, stripTags } from "../answerText.js";
import { closeness, naturalScore } from "../naturalSpeech.js";

export const MATCH_THRESHOLD = 0.8;
// Dưới ngưỡng nhưng từ mức này thì báo "gần đúng rồi" để người chơi nói lại
export const NEAR_MISS = 0.55;

const SENTENCE_END = /[.!?。！？…]$/;
const SYNONYM_SPLIT = /\s*[,;/、，；\n]\s*/;

/** Các cách nói chưa chuẩn hóa: cả câu, và từng nghĩa khi ngăn bởi , ; / (câu trọn vẹn thì không tách). */
export function rawForms(text) {
  const base = stripTags(String(text || ""));
  const parts = SENTENCE_END.test(base) ? [] : base.split(SYNONYM_SPLIT);
  // "km/h", "A, B": mảnh một chữ cái không phải một nghĩa riêng
  const synonyms = parts.length > 1 && parts.every((part) => part.length > 1 || NO_SPACE.test(part)) ? parts : [];
  return [...new Set([base, ...synonyms].map((item) => item.trim()).filter(Boolean))];
}

/** Các cách nói được chấp nhận, đã chuẩn hóa để so. */
export function spokenForms(text) {
  return [...new Set(rawForms(text).map(speechKey).filter(Boolean))];
}

/** Đoạn cùng độ dài trong câu nghe được giống đáp án tới đâu. */
function windowScore(heard, form) {
  if (NO_SPACE.test(form)) {
    if (heard.includes(form)) return 1;
    let best = similarity(heard, form);
    for (let i = 0; i + form.length <= heard.length; i += 1) {
      best = Math.max(best, similarity(heard.slice(i, i + form.length), form));
    }
    return best;
  }
  if (` ${heard} `.includes(` ${form} `)) return 1;
  const words = heard.split(" ");
  const size = form.split(" ").length;
  let best = 0;
  for (let i = 0; i + size <= words.length; i += 1) {
    best = Math.max(best, similarity(words.slice(i, i + size).join(" "), form));
  }
  return best;
}

/** Điểm khớp 0..1 của một câu nghe được với một đáp án; dưới ngưỡng thì 0. */
export function matchScore(transcript, answer) {
  const heard = speechKey(transcript);
  if (!heard) return 0;
  let best = 0;
  for (const raw of rawForms(answer)) {
    const form = speechKey(raw);
    if (!form) continue;
    if (heard === form) return 1;
    // Tiếng viết liền giữ cách so cũ; còn lại nghe hiểu như người: ngữ âm, tiếng đệm, mạo từ, viết tắt
    const score = NO_SPACE.test(form) ? windowScore(heard, form) : naturalScore(transcript, raw);
    if (score >= (NO_SPACE.test(form) ? MATCH_THRESHOLD : 0.01)) best = Math.max(best, score);
  }
  return best;
}

/** Mục tiêu người chơi gần nói trúng (để động viên nói lại), hoặc null. */
export function nearMiss(transcripts, candidates) {
  let best = null;
  for (const candidate of candidates) {
    for (const transcript of transcripts) {
      for (const text of candidate.texts) {
        for (const raw of rawForms(text)) {
          const score = closeness(transcript, raw);
          if (score >= NEAR_MISS && (!best || score > best.score)) best = { candidate, score, text: raw };
        }
      }
    }
  }
  return best;
}

/**
 * Chọn mục tiêu khớp nhất. `candidates`: [{ id, texts, urgency }], `transcripts`: các cách hiểu.
 * Khớp chính xác thắng khớp gần đúng; bằng nhau thì con gấp hơn (gần tường hơn) thắng.
 */
export function findTarget(transcripts, candidates) {
  let best = null;
  for (const candidate of candidates) {
    let score = 0;
    for (const transcript of transcripts) {
      for (const text of candidate.texts) score = Math.max(score, matchScore(transcript, text));
    }
    if (!score) continue;
    if (!best || score > best.score || (score === best.score && candidate.urgency > best.candidate.urgency)) {
      best = { candidate, score };
    }
  }
  return best?.candidate ?? null;
}

/* ---------- Đoạn nghe dần ---------- */

/** Phần đã dùng của một đoạn: số từ (chữ viết liền thì số ký tự). */
export function consumedLength(transcript) {
  const text = String(transcript || "").trim();
  return NO_SPACE.test(text) ? text.length : text.split(/\s+/).filter(Boolean).length;
}

/** Phần còn lại của đoạn sau khi bỏ phần đã dùng, để một từ không bắn hai lần. */
export function tailAfter(transcript, consumed) {
  const text = String(transcript || "").trim();
  if (!consumed) return text;
  return NO_SPACE.test(text) ? text.slice(consumed) : text.split(/\s+/).slice(consumed).join(" ");
}

const headOf = (text, length) => (NO_SPACE.test(text) ? text.slice(0, length) : text.split(/\s+/).slice(0, length).join(" "));

/**
 * Dò một đoạn đang nghe từ chỗ đã dùng, lấy dần từng từ: `attack(cácCáchHiểu)` trả true khi bắn được.
 * Nhờ vậy một câu nói liền hai đáp án bắn được cả hai. Trả về độ dài đã dùng mới.
 */
export function scanSegment(alternatives, used, attack) {
  let consumed = used;
  let progressed = true;
  while (progressed) {
    progressed = false;
    const tails = alternatives.map((text) => tailAfter(text, consumed)).filter(Boolean);
    const longest = Math.max(0, ...tails.map(consumedLength));
    for (let length = 1; length <= longest && !progressed; length += 1) {
      if (!attack(tails.map((tail) => headOf(tail, length)))) continue;
      consumed += length;
      progressed = true;
    }
  }
  return consumed;
}
