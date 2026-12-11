/** Hàm thuần túy cho bài tập tương tác trong giáo trình (cột LessonExercise.itemsJson). */

const EXERCISE_TYPES = ["DIALOGUE_READING", "FILL_BLANK", "MULTIPLE_CHOICE", "REWRITE_ESSAY"];

const MAX_ITEMS = 200;
const MAX_OPTIONS = 8;
const LETTERS = "ABCDEFGH";

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

/** Tệp đã tải lên (/uploads/...) hoặc liên kết http(s); chuỗi khác trả về "". */
function mediaPath(value) {
  const path = String(value || "").trim();
  if (!path || path.length > 1000) return "";
  if (path.startsWith("/uploads/") && !path.includes("..")) return path;
  return /^https?:\/\/\S+$/i.test(path) ? path : "";
}

/** Đáp án trắc nghiệm đưa về chữ cái; nhận cả khi người nhập ghi nguyên văn lựa chọn. */
function answerLetter(raw, options) {
  const letter = raw.replace(/[.)]$/, "").toUpperCase();
  const position = letter.length === 1 ? LETTERS.indexOf(letter) : -1;
  if (position >= 0 && position < options.length) return letter;
  const matched = options.findIndex((option) => option.toLowerCase() === raw.toLowerCase());
  return matched >= 0 ? LETTERS[matched] : "";
}

// Mỗi hàm trả về null (dòng để trống, bỏ qua), { error } hoặc { item }
const BUILDERS = {
  DIALOGUE_READING(source) {
    const speaker = clean(source.speaker, 80);
    const text = clean(source.text, 4000);
    const translation = clean(source.translation, 4000);
    const rawAudio = clean(source.audioUrl, 1000);
    if (!speaker && !text && !translation && !rawAudio) return null;
    if (!text) return { error: "chưa nhập nội dung" };
    const audioUrl = mediaPath(rawAudio);
    if (rawAudio && !audioUrl) return { error: "liên kết âm thanh không hợp lệ" };
    return { item: { speaker, text, translation, audioUrl } };
  },

  FILL_BLANK(source) {
    const question = clean(source.question, 4000);
    const answer = clean(source.answer, 1000);
    const explanation = clean(source.explanation, 4000);
    if (!question && !answer && !explanation) return null;
    if (!question) return { error: "chưa nhập đề bài" };
    if (!answer) return { error: "chưa nhập đáp án" };
    return { item: { question, answer, explanation } };
  },

  MULTIPLE_CHOICE(source) {
    const question = clean(source.question, 4000);
    const options = (Array.isArray(source.options) ? source.options : []).map((item) =>
      clean(item, 1000)
    );
    while (options.length && !options[options.length - 1]) options.pop();
    const rawAnswer = clean(source.answer, 1000);
    const explanation = clean(source.explanation, 4000);
    if (!question && !options.length && !rawAnswer && !explanation) return null;
    if (!question) return { error: "chưa nhập câu hỏi" };
    if (options.length < 2) return { error: "cần ít nhất 2 lựa chọn" };
    if (options.length > MAX_OPTIONS) return { error: `tối đa ${MAX_OPTIONS} lựa chọn` };
    if (options.some((item) => !item)) return { error: "có lựa chọn bị bỏ trống" };
    const answer = answerLetter(rawAnswer, options);
    if (!answer) return { error: "đáp án phải là chữ cái của một lựa chọn (A, B, C…)" };
    return { item: { question, options, answer, explanation } };
  },

  REWRITE_ESSAY(source) {
    const question = clean(source.question, 4000);
    const hint = clean(source.hint, 1000);
    const answer = clean(source.answer, 4000);
    const explanation = clean(source.explanation, 4000);
    if (!question && !hint && !answer && !explanation) return null;
    if (!question) return { error: "chưa nhập đề bài" };
    if (!answer) return { error: "chưa nhập đáp án gợi ý" };
    return { item: { question, hint, answer, explanation } };
  },
};

/** Các dòng hợp lệ của một bài tập: { items } hoặc { error } nêu rõ dòng sai. */
function sanitizeItems(type, raw) {
  const build = BUILDERS[type];
  if (!build) return { error: "Loại bài tập không hợp lệ" };
  if (!Array.isArray(raw)) return { error: "Danh sách câu không hợp lệ" };
  if (raw.length > MAX_ITEMS) return { error: `Mỗi bài tập tối đa ${MAX_ITEMS} dòng` };

  const label = type === "DIALOGUE_READING" ? "Dòng" : "Câu";
  const items = [];
  for (const [index, source] of raw.entries()) {
    const built = build(source && typeof source === "object" ? source : {});
    if (!built) continue;
    if (built.error) return { error: `${label} ${index + 1}: ${built.error}` };
    items.push(built.item);
  }
  if (!items.length) return { error: "Bài tập cần ít nhất một câu có nội dung" };
  return { items };
}

module.exports = { EXERCISE_TYPES, mediaPath, sanitizeItems };
