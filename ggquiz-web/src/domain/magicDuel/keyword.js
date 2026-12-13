/** Từ khóa chính của một câu đề, để tô sáng khi gợi ý (hàm thuần túy). */

const STOPWORDS = new Set(
  (
    "a an the of to in on at for and or is are be been with that this these those it its as by from into than then " +
    "which who whom whose when where while used something someone very more most " +
    "một của và các những cái con người được có cho với trong khi để về đến từ hoặc hay là thì mà như rằng này đó kia"
  ).split(" ")
);

/**
 * Cắt chuỗi thành [trước, từ khóa, sau]; không tìm được thì [cả chuỗi, "", ""].
 * Intl.Segmenter tách được cả tiếng viết liền (Trung, Nhật, Thái).
 */
export function splitKeyword(text, lang) {
  let segments;
  try {
    segments = [...new Intl.Segmenter(lang && lang !== "auto" ? lang : undefined, { granularity: "word" }).segment(text)];
  } catch {
    segments = [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)];
  }
  const best = segments
    .filter((part) => part.isWordLike && !STOPWORDS.has(part.segment.toLowerCase()))
    .reduce((top, part) => (!top || part.segment.length > top.segment.length ? part : top), null);
  if (!best) return [text, "", ""];
  return [text.slice(0, best.index), best.segment, text.slice(best.index + best.segment.length)];
}
