/**
 * Tùy chọn nhanh khi nhờ Trợ thủ linh thú soạn học phần / đề thi (hàm thuần túy).
 * Mọi lựa chọn đều không bắt buộc: bỏ trống thì Trợ thủ linh thú tự chọn theo yêu cầu bằng chữ.
 */

import { languageName, MAX_TARGET_LANGUAGES } from "./cardLanguages";
import { gradeLabel } from "./dataLabels";
import { vietnameseLanguageName } from "../data/languages";
import { msg, t } from "../i18n";

export const TARGET_COUNTS = Array.from({ length: MAX_TARGET_LANGUAGES }, (_, i) => i + 1);
// Giá trị giữ tiếng Việt vì được gửi cho Trợ thủ linh thú; nơi hiển thị gọi t()
export const LEVELS = [
  msg("Cơ bản / A1–A2"),
  msg("Trung cấp / B1–B2"),
  msg("Nâng cao / C1"),
  msg("Chuyên ngành"),
];
export const CARD_COUNTS = [10, 15, 20, 30];

export const EXAM_GRADES = [
  ...Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`),
  "Đại học",
  "TOEIC",
  "IELTS",
  "Khác",
];
export const DURATIONS = [15, 30, 45, 60, 90];
export const QUESTION_COUNTS = [10, 15, 20, 40, 50];

/** `hint` nói cho Trợ thủ linh thú biết dạng đó ứng với loại câu nào trong đề. */
export const QUESTION_KINDS = [
  { id: "mcq", get label() { return t("Trắc nghiệm"); }, hint: "trắc nghiệm (type mcq)" },
  { id: "reading", get label() { return t("Đọc hiểu"); }, hint: "đọc hiểu (type reading)" },
  { id: "listening", get label() { return t("Nghe"); }, hint: "nghe hiểu (type listening, có script)" },
  { id: "fill", get label() { return t("Điền từ"); }, hint: "điền từ (type cloze hoặc word_form)" },
  { id: "writing", get label() { return t("Viết luận"); }, hint: "viết luận (type writing)" },
  { id: "speaking", get label() { return t("Nói"); }, hint: "nói (type speaking)" },
];

const kindsOf = (options) =>
  QUESTION_KINDS.filter((kind) => options?.kinds?.includes(kind.id));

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
          options.grade ? gradeLabel(options.grade) : "",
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

/** Đoạn yêu cầu gửi kèm tin nhắn cho Trợ thủ linh thú. */
export function optionsInstruction(tool, options) {
  if (!options) return "";
  const lines =
    tool === "exam"
      ? [
          options.grade && options.grade !== "Khác" ? `Khối / lớp: ${options.grade}` : "",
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

/** Khối và thời gian là giá trị cố định: đặt thẳng vào bản nháp để không phụ thuộc Trợ thủ linh thú. */
export function applyOptionsToDraft(tool, draft, options) {
  if (tool !== "exam" || !options) return draft;
  return {
    ...draft,
    ...(options.grade && options.grade !== "Khác" ? { grade: options.grade } : {}),
    ...(options.duration ? { durationMinutes: options.duration } : {}),
  };
}
