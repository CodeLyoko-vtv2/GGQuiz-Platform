/**
 * Giá trị tiếng Việt đã lưu trong cơ sở dữ liệu (khối lớp, môn, loại sách): giữ nguyên khi lưu
 * và so sánh, chỉ dịch lúc hiển thị. Giá trị người dùng tự nhập thì hiện đúng như đã nhập.
 */
import { msg, t } from "../i18n";
import { ALL_GRADES } from "./bookGrades";
import { ALL_SUBJECTS } from "./examMeta";

// Khai báo để từ điển có bản dịch cho các giá trị này
export const KNOWN_VALUES = [
  msg("Tất cả"),
  msg("Khác"),
  msg("Đại học"),
  msg("Tiếng Anh"),
  msg("Tiếng Pháp"),
  msg("Tiếng Đức"),
  msg("Tiếng Nga"),
  msg("Tiếng Trung"),
  msg("Tiếng Nhật"),
  msg("Tiếng Hàn"),
  msg("Tiếng Việt"),
  msg("Tiếng Việt (Ngữ Văn)"),
  msg("Ngữ văn"),
  msg("Sách học sinh"),
  msg("Sách bài tập"),
  msg("Tài liệu"),
  msg("Sách giáo khoa"),
  msg("Sách tham khảo"),
  msg("Sách giáo viên"),
  msg("Sách tự học"),
  msg("Sách hướng dẫn"),
];

export function gradeLabel(grade) {
  // Bí kíp "Tự chọn" lưu khối lớp rỗng: không hiện gì
  if (!String(grade || "").trim()) return "";
  const number = /^Lớp (\d+)$/.exec(grade || "")?.[1];
  return number ? t("Lớp {number}", { number }) : t(grade);
}

/** Môn học đã lưu (mục có sẵn được dịch, tên tự nhập giữ nguyên); rỗng nếu chưa chọn. */
export function subjectLabel(subject) {
  const value = String(subject || "").trim();
  return value ? t(value) : "";
}

/** Các lựa chọn của bộ lọc môn học: "Tất cả môn học" rồi từng mục của `choices` (subjectChoices trong examMeta.js). */
export function subjectFilterOptions(choices) {
  return [{ key: ALL_SUBJECTS, label: t("Tất cả môn học") }, ...choices.map((key) => ({ key, label: subjectLabel(key) }))];
}

/**
 * Các lựa chọn của bộ lọc khối lớp: "Tất cả khối lớp" rồi từng mục của `choices` (gradeChoices trong
 * bookGrades.js), `key` là giá trị đã lưu. Tên tự nhập hiện nguyên văn.
 */
export function gradeFilterOptions(choices) {
  return [{ key: ALL_GRADES, label: t("Tất cả khối lớp") }, ...choices.map((key) => ({ key, label: gradeLabel(key) }))];
}
