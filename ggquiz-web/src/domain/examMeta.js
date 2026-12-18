/**
 * Thông tin chung của bí kíp dùng chung cho "Tạo bí kíp" (thủ công, tự động) và "Chỉnh sửa bí kíp":
 * danh sách Môn học, Khối / Lớp, Thời gian, Số câu và cách xử lý mục "Khác" (ô tự nhập).
 * Hàm thuần túy (không import i18n). Giá trị lưu giữ tiếng Việt, chỉ dịch lúc hiển thị (domain/dataLabels.js).
 *
 * Một lựa chọn trên form là `{ option, custom }`: `option` là id của mục đang chọn (chuỗi), `custom` là nội dung
 * ô tự nhập khi chọn "Khác". Hai giá trị được giữ riêng để chọn "Khác" mà chưa gõ gì vẫn hiện ô nhập.
 */

export const OTHER = "Khác";
// "Tự chọn": không gắn khối / lớp (lưu chuỗi rỗng); với Tạo tự động là để Siêu thú hộ mệnh tự chọn
export const ANY = "";

// Máy chủ cũng giới hạn đúng các độ dài / khoảng này: cùng một bản ở shared/rules/examMeta.js
import { GRADE_MAX_LENGTH, SUBJECT_MAX_LENGTH, MIN_DURATION, MAX_DURATION } from "../../../shared/rules/examMeta.js";

export { GRADE_MAX_LENGTH, SUBJECT_MAX_LENGTH, MIN_DURATION, MAX_DURATION };
export const MIN_QUESTION_COUNT = 1;
// Siêu thú hộ mệnh soạn mới tối đa 100 câu một lượt (MAX_QUESTIONS, ggquiz-backend/domain/examDraft.js)
export const MAX_QUESTION_COUNT = 100;
export const DEFAULT_DURATION = 45;

export const GRADE_PRESETS = [
  ANY,
  ...Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`),
  "Đại học",
  "IELTS",
  "TOEIC",
  "VSTEP",
  "TOEFL iBT",
  "Cambridge English",
  "TOPIK",
  "HSK",
  "JLPT",
  OTHER,
];

export const SUBJECT_PRESETS = ["Tiếng Việt (Ngữ Văn)", "Tiếng Anh", "Tiếng Hàn", "Tiếng Trung", "Tiếng Nhật", OTHER];
// Các môn có sẵn (không gồm "Khác"): nguồn chung của ô chọn môn khi tạo bí kíp và của bộ lọc Môn học
export const PRESET_SUBJECTS = SUBJECT_PRESETS.filter((subject) => subject !== OTHER);
/** Giá trị của "không lọc theo môn học". */
export const ALL_SUBJECTS = "Tất cả";

export const DURATION_PRESETS = [15, 30, 45, 60, 90];
export const QUESTION_COUNT_PRESETS = [10, 15, 20, 30, 60];

const collapse = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

const subjectKey = (value) => collapse(value).toLocaleLowerCase("vi");

/**
 * Các lựa chọn lọc môn học (chưa gồm "Tất cả"): các môn có sẵn, rồi mọi tên tự nhập có trong `subjects`
 * (môn của các bí kíp đang có), mỗi tên một lần (không phân biệt hoa thường), theo A → Z.
 */
export function subjectChoices(subjects = []) {
  const known = new Set(PRESET_SUBJECTS.map(subjectKey));
  const custom = new Map();
  for (const subject of subjects) {
    const name = collapse(subject);
    if (name && !known.has(subjectKey(name)) && !custom.has(subjectKey(name))) custom.set(subjectKey(name), name);
  }
  return [...PRESET_SUBJECTS, ...[...custom.values()].sort((a, b) => a.localeCompare(b, "vi"))];
}

/** Lựa chọn đang áp dụng: `value` nếu còn nằm trong `choices`, không thì "Tất cả". */
export const activeSubject = (value, choices) =>
  choices.find((subject) => subjectKey(subject) === subjectKey(value)) ?? ALL_SUBJECTS;

export const matchesSubject = (item, filter) =>
  filter === ALL_SUBJECTS || subjectKey(item.subject) === subjectKey(filter);

export const emptyChoice = (option = ANY) => ({ option, custom: "" });

/** Giá trị đã lưu → lựa chọn trên form. Giá trị không có trong danh sách là "Khác" + nội dung tự nhập. */
export function splitChoice(value, presets) {
  const text = collapse(value);
  if (!text) return emptyChoice(ANY);
  if (text === OTHER) return emptyChoice(OTHER);
  const preset = presets.find((item) => String(item) === text);
  return preset !== undefined ? emptyChoice(String(preset)) : { option: OTHER, custom: text };
}

/** Lựa chọn trên form → giá trị lưu. Chọn "Khác" mà chưa nhập gì thì là chuỗi rỗng. */
export function joinChoice(choice) {
  if (!choice) return "";
  return choice.option === OTHER ? collapse(choice.custom) : collapse(choice.option);
}

/** Chọn "Khác" nhưng chưa nhập gì. */
export const isMissingCustom = (choice) => choice?.option === OTHER && !collapse(choice.custom);

/** Số phút đã lưu → lựa chọn (mức có sẵn hoặc "Khác"). */
export function splitDuration(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return emptyChoice(String(DEFAULT_DURATION));
  return DURATION_PRESETS.includes(value) ? emptyChoice(String(value)) : { option: OTHER, custom: String(value) };
}

/** Số nguyên trong khoảng [min, max] của lựa chọn số (thời gian, số câu); null nếu chưa chọn hoặc không hợp lệ. */
export function joinNumberChoice(choice, { min, max }) {
  const raw = joinChoice(choice);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isInteger(value) && value >= min && value <= max ? value : null;
}

export const joinDuration = (choice) => joinNumberChoice(choice, { min: MIN_DURATION, max: MAX_DURATION });
export const joinQuestionCount = (choice) =>
  joinNumberChoice(choice, { min: MIN_QUESTION_COUNT, max: MAX_QUESTION_COUNT });
