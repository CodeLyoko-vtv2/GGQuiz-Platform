/**
 * Khối lớp của sách. PRESET_GRADES và cách chuẩn hóa lặp lại backend (domain/bookGrades.js) và web
 * (src/domain/bookGrades.js); kiểm thử ggquiz-backend/test/bookGrades.sync.test.js bắt ba bản phải khớp nhau.
 * Luật kiểm tra thật nằm ở máy chủ.
 *
 * Ô "Khối lớp" gợi ý danh sách cố định nhưng gõ được tên bất kỳ (Thạc sĩ, Ôn thi THPTQG...): tên đó được lưu
 * nguyên văn và tự thành một lựa chọn riêng của bộ lọc, xếp sau "Đại học".
 */
export const MAX_CUSTOM_GRADE = 40;

export const PRESET_GRADES = [...Array.from({ length: 12 }, (_, index) => `Lớp ${index + 1}`), "Đại học"];

export const cleanGrade = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
export const gradeKey = (value) => cleanGrade(value).toLocaleLowerCase("vi");

const PRESET_KEYS = new Set(PRESET_GRADES.map(gradeKey));

/** Danh sách cố định rồi mọi tên tự nhập có trong `grades`, mỗi tên một lần, theo A → Z. */
export function gradeChoices(grades = []) {
  const custom = new Map();
  for (const grade of grades) {
    const name = cleanGrade(grade);
    if (name && !PRESET_KEYS.has(gradeKey(name)) && !custom.has(gradeKey(name))) custom.set(gradeKey(name), name);
  }
  return [...PRESET_GRADES, ...[...custom.values()].sort((a, b) => a.localeCompare(b, "vi"))];
}

export const ALL_GRADES_LABEL = "Tất cả khối lớp";

/** Lựa chọn của bộ lọc danh sách (giá trị rỗng là không lọc). */
export const gradeFilterOptions = (choices) => [
  { value: "", label: ALL_GRADES_LABEL },
  ...choices.map((value) => ({ value, label: value })),
];

/** Sách có thuộc khối lớp đang lọc không (rỗng = mọi khối lớp). */
export const matchesGrade = (book, grade) => !grade || gradeKey(book.grade) === gradeKey(grade);
