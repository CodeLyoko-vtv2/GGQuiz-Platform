/**
 * Khối lớp của sách (hàm thuần túy, không nhập `../i18n` để chạy được trong Node).
 * PRESET_GRADES và cách chuẩn hóa lặp lại backend (domain/bookGrades.js) và admin (domain/bookGrades.js);
 * kiểm thử ggquiz-backend/test/bookGrades.sync.test.js bắt ba bản phải khớp nhau.
 *
 * Giá trị lưu là tiếng Việt. Ngoài danh sách cố định, quản trị viên gõ được tên khối lớp bất kỳ
 * (Thạc sĩ, Ôn thi THPTQG...): tên đó hiện nguyên văn và tự thành một lựa chọn lọc riêng, xếp sau "Đại học".
 */
export const PRESET_GRADES = [...Array.from({ length: 12 }, (_, index) => `Lớp ${index + 1}`), "Đại học"];

/** Giá trị của "không lọc theo khối lớp". */
export const ALL_GRADES = "Tất cả";

/** Bỏ khoảng trắng thừa ở hai đầu và giữa các chữ. */
export const cleanGrade = (value) => String(value ?? "").trim().replace(/\s+/g, " ");
/** Khóa so sánh: hai tên chỉ khác hoa / thường hoặc khoảng trắng là một khối lớp. */
export const gradeKey = (value) => cleanGrade(value).toLocaleLowerCase("vi");

const PRESET_RANK = new Map(PRESET_GRADES.map((grade, index) => [gradeKey(grade), index]));

/** Vị trí khi xếp "theo lớp": mục có sẵn theo thứ tự, mọi tên tự nhập đứng sau "Đại học". */
export const gradeRank = (grade) => PRESET_RANK.get(gradeKey(grade)) ?? PRESET_GRADES.length;

/** So sánh hai khối lớp: theo thứ tự có sẵn, các tên tự nhập theo A → Z. */
export const compareGrades = (a, b) =>
  gradeRank(a) - gradeRank(b) ||
  (gradeRank(a) === PRESET_GRADES.length ? cleanGrade(a).localeCompare(cleanGrade(b), "vi") : 0);

/**
 * Các lựa chọn lọc khối lớp (chưa gồm "Tất cả"): danh sách cố định, rồi mọi tên tự nhập có trong `grades`
 * (khối lớp của các cuốn sách đang có), mỗi tên một lần, theo A → Z.
 */
export function gradeChoices(grades = []) {
  const custom = new Map();
  for (const grade of grades) {
    const name = cleanGrade(grade);
    if (name && !PRESET_RANK.has(gradeKey(name)) && !custom.has(gradeKey(name))) custom.set(gradeKey(name), name);
  }
  return [...PRESET_GRADES, ...[...custom.values()].sort(compareGrades)];
}

/** Lựa chọn đang áp dụng: `value` nếu còn nằm trong `choices`, không thì "Tất cả". */
export const activeGrade = (value, choices) =>
  choices.find((grade) => gradeKey(grade) === gradeKey(value)) ?? ALL_GRADES;

export const matchesGrade = (book, filter) => filter === ALL_GRADES || gradeKey(book.grade) === gradeKey(filter);
