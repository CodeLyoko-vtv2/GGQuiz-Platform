export const OTHER_GRADE = "Khác";

// Máy chủ cũng giới hạn đúng độ dài này (examController.js)
export const GRADE_MAX_LENGTH = 50;

export const GRADE_OPTIONS = [
  ...Array.from({ length: 12 }, (_, i) => `Lớp ${i + 1}`),
  OTHER_GRADE,
];

/** Tách giá trị đã lưu thành lựa chọn trong menu và nội dung tự nhập. */
export function splitGrade(grade) {
  const value = String(grade || "").trim();
  if (!value) return { option: "Lớp 10", custom: "" };
  if (value === OTHER_GRADE) return { option: OTHER_GRADE, custom: "" };
  if (GRADE_OPTIONS.includes(value)) return { option: value, custom: "" };
  return { option: OTHER_GRADE, custom: value };
}

/** Giá trị gửi lên máy chủ; chuỗi rỗng khi chọn "Khác" mà chưa nhập gì. */
export function joinGrade(option, custom) {
  return option === OTHER_GRADE ? String(custom || "").trim() : option;
}
