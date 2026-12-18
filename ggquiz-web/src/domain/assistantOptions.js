/**
 * Tùy chọn nhanh khi nhờ Siêu thú hộ mệnh soạn học phần / đề thi (hàm thuần túy).
 * Mọi lựa chọn đều không bắt buộc: bỏ trống thì Siêu thú hộ mệnh tự chọn theo yêu cầu bằng chữ.
 */

import { languageName, MAX_TARGET_LANGUAGES } from "./cardLanguages";
import { gradeLabel, subjectLabel } from "./dataLabels";
import {
  ANY,
  GRADE_PRESETS,
  OTHER,
  SUBJECT_PRESETS,
  emptyChoice,
  joinChoice,
  joinDuration,
  joinQuestionCount,
  splitChoice,
} from "./examMeta";
import { EXAM_FORMATS } from "../utils/examFormats";
import { vietnameseLanguageName } from "../data/languages";
import { msg, t } from "../i18n";

export const TARGET_COUNTS = Array.from({ length: MAX_TARGET_LANGUAGES }, (_, i) => i + 1);
// Giá trị giữ tiếng Việt vì được gửi cho Siêu thú hộ mệnh; nơi hiển thị gọi t()
export const LEVELS = [
  msg("Cơ bản / A1–A2"),
  msg("Trung cấp / B1–B2"),
  msg("Nâng cao / C1"),
  msg("Chuyên ngành"),
];
export const CARD_COUNTS = [10, 15, 20, 30];

/**
 * Dạng câu của Tạo tự động = đúng 10 dạng của Tạo thủ công (EXAM_FORMATS). `hint` nói cho Siêu thú hộ mệnh biết
 * dạng đó ứng với `type` nào trong JSON bản nháp (ggquiz-backend/controllers/contentDraftController.js).
 */
const KIND_HINTS = {
  mcq: "trắc nghiệm thông thường (type mcq)",
  pronunciation: "trắc nghiệm phát âm (type pronunciation)",
  cloze: "đọc điền từ (type cloze, có passage)",
  reading: "đọc hiểu (type reading, có passage)",
  listening_tf: "nghe True/False (type listening_tf, có script)",
  listening_mcq: "nghe trắc nghiệm (type listening, có script)",
  word_form: "điền dạng đúng của từ (type word_form)",
  sentence_rewrite: "viết lại câu (type sentence_rewrite)",
  writing: "viết luận (type writing)",
  speaking: "nói (type speaking)",
};

export const QUESTION_KINDS = EXAM_FORMATS.map((format) => ({
  id: format.id,
  get label() {
    return format.name;
  },
  hint: KIND_HINTS[format.id],
}));

// Dạng của các tin nhắn cũ trong lịch sử, chỉ để tóm tắt và gửi lại đúng như trước
const LEGACY_KINDS = [
  { id: "listening", get label() { return t("Nghe"); }, hint: "nghe hiểu (type listening, có script)" },
  { id: "fill", get label() { return t("Điền từ"); }, hint: "điền từ (type cloze hoặc word_form)" },
];

const kindsOf = (options) =>
  [...QUESTION_KINDS, ...LEGACY_KINDS].filter((kind) => options?.kinds?.includes(kind.id));

/**
 * Các ô chọn có mục "Khác" giữ hai thứ: `<key>Choice` (trạng thái trên form, { option, custom }) và `<key>`
 * (giá trị đã chốt gửi cho Siêu thú hộ mệnh; undefined = để Siêu thú tự chọn). Tin nhắn cũ chỉ có `<key>`.
 */
const CHOICE_READERS = {
  grade: (choice) => joinChoice(choice) || undefined,
  subject: (choice) => joinChoice(choice) || undefined,
  duration: (choice) => joinDuration(choice) || undefined,
  count: (choice) => joinQuestionCount(choice) || undefined,
};

export function examChoiceOf(options, key) {
  const saved = options?.[`${key}Choice`];
  if (saved) return saved;
  const value = options?.[key];
  if (value == null || value === "") return emptyChoice(ANY);
  if (key === "grade") return splitChoice(value, GRADE_PRESETS);
  if (key === "subject") return splitChoice(value, SUBJECT_PRESETS);
  return { option: String(value), custom: "" };
}

export function withExamChoice(options, key, choice) {
  return { ...options, [`${key}Choice`]: choice, [key]: CHOICE_READERS[key](choice) };
}

const usableGrade = (grade) => (grade && grade !== OTHER ? grade : "");
const clip = (value, max) => String(value || "").trim().slice(0, max);

export function toggleKind(options, kindId) {
  const kinds = options?.kinds || [];
  return {
    ...options,
    kinds: kinds.includes(kindId) ? kinds.filter((id) => id !== kindId) : [...kinds, kindId],
  };
}

/** Số ô chọn ngôn ngữ đích đang hiện; chưa chọn số lượng thì là 1. */
export const targetSlots = (options) => options?.targetCount || 1;

const chosenTargets = (options) =>
  Array.from({ length: targetSlots(options) }, (_, i) => options?.targetLanguages?.[i] || "");

/** Ngôn ngữ gửi riêng cho /ai/draft để máy chủ buộc đủ số định nghĩa; undefined nếu chưa chọn gì. */
export function draftLanguagesOf(options) {
  const targets = chosenTargets(options);
  if (!options?.sourceLanguage && !options?.targetCount && !targets.some(Boolean)) return undefined;
  return { source: options.sourceLanguage || "", count: options.targetCount || 0, targets };
}

function languageSummary(options) {
  // Tin nhắn cũ trong lịch sử lưu tên ngôn ngữ thay vì mã
  const old = [options.termLanguage, options.definitionLanguage];
  if (old.some(Boolean)) return `${old[0] || "?"} → ${old[1] || "?"}`;

  const targets = chosenTargets(options);
  if (options.sourceLanguage || targets.some(Boolean)) {
    const names = targets.map((code) => languageName(code, "?")).join(", ");
    return `${languageName(options.sourceLanguage, "?")} → ${names}`;
  }
  return options.targetCount ? t("{count} ngôn ngữ đích", { count: options.targetCount }) : "";
}

function languageLines(options) {
  const named = (code) => `${vietnameseLanguageName(code)} (${code})`;
  const targets = chosenTargets(options);
  return [
    options.sourceLanguage ? `Ngôn ngữ nguồn (thuật ngữ): ${named(options.sourceLanguage)}` : "",
    options.targetCount ? `Số ngôn ngữ đích: ${options.targetCount}` : "",
    ...targets.map((code, i) =>
      code
        ? `Ngôn ngữ đích${targets.length > 1 ? ` ${i + 1}` : ""} (định nghĩa): ${named(code)}`
        : ""
    ),
  ];
}

/** Tóm tắt ngắn hiện dưới tin nhắn đã gửi. Chuỗi rỗng = chưa chọn gì. */
export function optionsSummary(tool, options) {
  if (!options) return "";
  const parts =
    tool === "exam"
      ? [
          clip(options.title, 60),
          usableGrade(options.grade) ? gradeLabel(options.grade) : "",
          options.subject ? subjectLabel(options.subject) : "",
          options.duration ? t("{count} phút", { count: options.duration }) : "",
          kindsOf(options)
            .map((kind) => kind.label)
            .join(", "),
          options.count ? t("{count} câu", { count: options.count }) : "",
        ]
      : [
          languageSummary(options),
          options.level ? t(options.level) : "",
          options.count ? t("{count} thẻ", { count: options.count }) : "",
        ];
  return parts.filter(Boolean).join(" · ");
}

/** Đoạn yêu cầu gửi kèm tin nhắn cho Siêu thú hộ mệnh. */
export function optionsInstruction(tool, options) {
  if (!options) return "";
  const lines =
    tool === "exam"
      ? [
          clip(options.title, 200) ? `Tên bí kíp (dùng đúng tên này): ${clip(options.title, 200)}` : "",
          clip(options.description, 500) ? `Mô tả bí kíp: ${clip(options.description, 500)}` : "",
          options.subject ? `Môn học: ${options.subject}` : "",
          usableGrade(options.grade) ? `Khối / lớp: ${options.grade}` : "",
          options.duration ? `Thời gian làm bài: ${options.duration} phút` : "",
          kindsOf(options).length
            ? `Dạng câu hỏi (chỉ dùng các dạng này): ${kindsOf(options)
                .map((kind) => kind.hint)
                .join("; ")}`
            : "",
          options.count ? `Số câu: đúng ${options.count} câu` : "",
        ]
      : [
          // Tin nhắn cũ trong lịch sử lưu tên ngôn ngữ thay vì mã
          options.termLanguage ? `Ngôn ngữ thuật ngữ: tiếng ${options.termLanguage}` : "",
          options.definitionLanguage ? `Ngôn ngữ định nghĩa: tiếng ${options.definitionLanguage}` : "",
          ...languageLines(options),
          options.level ? `Trình độ: ${options.level}` : "",
          options.count ? `Số thẻ: đúng ${options.count} thẻ` : "",
        ];
  const filled = lines.filter(Boolean);
  return filled.length ? `Tùy chọn đã chọn:\n${filled.map((line) => `- ${line}`).join("\n")}` : "";
}

/** Tên, mô tả, môn, khối và thời gian là giá trị cố định: đặt thẳng vào bản nháp để không phụ thuộc Siêu thú hộ mệnh. */
export function applyOptionsToDraft(tool, draft, options) {
  if (tool !== "exam" || !options) return draft;
  return {
    ...draft,
    ...(clip(options.title, 200) ? { title: clip(options.title, 200) } : {}),
    ...(clip(options.description, 500) ? { description: clip(options.description, 500) } : {}),
    ...(options.subject ? { subject: options.subject } : {}),
    ...(usableGrade(options.grade) ? { grade: options.grade } : {}),
    ...(options.duration ? { durationMinutes: options.duration } : {}),
  };
}
