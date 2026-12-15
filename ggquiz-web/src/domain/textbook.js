/** Hàm thuần túy cho giáo trình: khối lớp, mục lục và vị trí theo trang. */
import { t } from "../i18n";
import { gradeLabel } from "./dataLabels";

export const ALL_GRADES = "Tất cả";
export const GRADES = [...Array.from({ length: 12 }, (_, index) => `Lớp ${index + 1}`), "Khác"];
export const GRADE_FILTERS = [ALL_GRADES, ...GRADES];

// Loại sách lưu ở Textbook.subtitle
export const ALL_TYPES = "Tất cả";
export const BOOK_TYPE_FILTERS = [ALL_TYPES, "Sách học sinh", "Sách bài tập", "Tài liệu"];

const gradeRank = (grade) => {
  const index = GRADES.indexOf(grade);
  return index < 0 ? GRADES.length : index;
};

/** Lọc theo khối lớp, loại sách và tên (không phân biệt dấu), xếp theo khối rồi tên. */
export function filterBooks(books, { grade = ALL_GRADES, type = ALL_TYPES, query = "" } = {}) {
  const fold = (value) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase();
  const needle = fold(query).trim();
  return books
    .filter((book) => grade === ALL_GRADES || book.grade === grade)
    .filter((book) => type === ALL_TYPES || book.subtitle === type)
    .filter((book) => !needle || fold(book.title).includes(needle))
    .sort((a, b) => gradeRank(a.grade) - gradeRank(b.grade) || a.title.localeCompare(b.title, "vi"));
}

/** Những chữ dùng để tìm một cuốn sách, cả bản gốc lẫn bản dịch đang hiển thị. */
export const bookSearchValues = (book) => [
  book.title,
  book.subject,
  t(book.subject),
  book.subtitle,
  t(book.subtitle),
  book.grade,
  gradeLabel(book.grade),
];

export const isReviewUnit = (unit) => /^\s*(review|ôn tập)/i.test(unit?.code || "");

/** Mọi tiểu mục theo thứ tự mục lục, mỗi mục kèm Unit chứa nó. */
export function flattenLessons(units = []) {
  return units.flatMap((unit) => unit.lessons.map((lesson) => ({ ...lesson, unit })));
}

// Phần tử bắt đầu gần nhất mà không vượt quá `page`; cùng trang thì lấy phần tử đứng trước
function latestStartingBy(list, page, pageOf) {
  return list.reduce(
    (best, item) => (pageOf(item) <= page && (!best || pageOf(item) > pageOf(best)) ? item : best),
    null
  );
}

/** Unit chứa trang `page` (null nếu là trang bìa, lời nói đầu...). */
export function unitAtPage(units, page) {
  return latestStartingBy(units || [], page, (unit) => unit.startPage);
}

/** Tiểu mục đang nằm ở trang `page`, trong đúng Unit của trang đó. */
export function lessonAtPage(units, page) {
  const unit = unitAtPage(units, page);
  if (!unit) return null;
  const lesson = latestStartingBy(unit.lessons, page, (item) => item.pdfPage);
  return lesson ? { ...lesson, unit } : null;
}

export function clampPage(page, total) {
  const value = Math.round(Number(page) || 1);
  return Math.max(1, total ? Math.min(total, value) : value);
}

export const unitLabel = (unit) => (unit?.title ? `${unit.code}: ${unit.title}` : unit?.code || "");

const SPEECH_LANGS = {
  "Tiếng Anh": "en",
  "Tiếng Pháp": "fr",
  "Tiếng Đức": "de",
  "Tiếng Nga": "ru",
  "Tiếng Trung": "zh",
  "Tiếng Nhật": "ja",
  "Tiếng Hàn": "ko",
  "Tiếng Việt": "vi",
  "Ngữ văn": "vi",
};

/** Giọng đọc tự động theo môn của sách. */
export const speechLangFor = (subject) => SPEECH_LANGS[String(subject || "").trim()] || "auto";

const BLANK = /_{3,}/g;

/**
 * Tách đề bài điền khuyết thành các mảnh chữ và ô trống. Nhiều ô thì đáp án ghi cách nhau bằng "|".
 * Trả về [{ text }] hoặc [{ blank: "đáp án" }]; đề không có "___" thì không có ô nào.
 */
export function splitBlanks(question, answer) {
  const pieces = String(question || "").split(BLANK);
  const blanks = pieces.length - 1;
  const answers = String(answer || "").split("|").map((item) => item.trim());
  const answerAt = (index) => {
    if (answers.length === blanks) return answers[index];
    return index === 0 ? String(answer || "") : "…";
  };
  return pieces.flatMap((text, index) =>
    index < blanks ? [{ text }, { blank: answerAt(index) }] : [{ text }]
  );
}
