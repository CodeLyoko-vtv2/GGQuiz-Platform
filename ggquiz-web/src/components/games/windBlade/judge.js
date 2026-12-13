// So chữ đang gõ với từ trên đầu địch: dùng chung bộ so đáp án của trò chơi, thêm hai tùy chọn hoa thường / không dấu.
import { isAnswer, typingProgress } from "../../../utils/gameCards";
import { answerVariants, normalizeAnswer } from "../../../domain/answerText";

/** Cùng phép làm sạch như `normalizeAnswer` nhưng giữ hoa thường. */
const clean = (text) =>
  String(text || "")
    .normalize("NFKC")
    .replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

/** Bỏ dấu, giữ hoa thường: để so phần đầu đang gõ khi phân biệt chữ hoa. */
const caseFold = (text) =>
  String(text || "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/['’‘`´]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/^ /, "");

/** Các dạng của một từ trong trận: { show (chữ hiển thị), key (chữ để so) }. */
export function formsOf(answers) {
  const forms = new Map();
  for (const answer of answers) {
    for (const variant of answerVariants(answer.text)) {
      const key = normalizeAnswer(variant) || variant.trim();
      if (key && !forms.has(key)) forms.set(key, { key, show: clean(variant) || variant.trim() });
    }
  }
  return [...forms.values()];
}

export function createJudge({ caseSensitive, noAccents }) {
  return (typed, word) => {
    let best = null;
    for (const { key, show } of word.forms) {
      const progress = typingProgress(typed, [key]);
      const exact = isAnswer(typed, [key]);
      if (progress === null && !exact) continue;
      if (caseSensitive && !caseFold(show).startsWith(caseFold(typed))) continue;
      const complete = exact || (noAccents && progress === 1);
      const done = complete ? show.length : Math.min(show.length, Math.round(progress * show.length));
      if (!best || (complete && !best.exact) || (complete === best.exact && done > best.done)) {
        best = { exact: complete, done, form: show };
      }
    }
    return best;
  };
}
