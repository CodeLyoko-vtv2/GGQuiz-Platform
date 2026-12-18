/** Hằng số và hàm thuần túy cho trang biên soạn sách. Luật kiểm tra thật nằm ở máy chủ. */

// Gợi ý của các ô combobox trong form sách (vẫn gõ được giá trị khác). Loại sách khớp backend domain/bookTypes.js.
export const BOOK_TYPES = ["Sách giáo khoa", "Sách bài tập", "Sách tham khảo", "Sách giáo viên", "Sách tự học", "Sách hướng dẫn"];
export const SUBJECTS = ["Tiếng Việt", "Tiếng Anh", "Tiếng Hàn", "Tiếng Nhật", "Tiếng Trung"];

// Tên loại sách cũ: hiện theo tên mới, lưu lại thì máy chủ đổi luôn
const LEGACY_BOOK_TYPES = { "Sách học sinh": "Sách giáo khoa", "Tài liệu": "Sách tham khảo" };
export const bookTypeOf = (subtitle) => LEGACY_BOOK_TYPES[subtitle] || subtitle || BOOK_TYPES[0];

export const SECTION_TAGS = [
  "GETTING STARTED",
  "A CLOSER LOOK 1",
  "A CLOSER LOOK 2",
  "COMMUNICATION",
  "SKILLS 1",
  "SKILLS 2",
  "LOOKING BACK",
];

export const MAX_OPTIONS = 8;
export const LETTERS = "ABCDEFGH";

export const EXERCISE_TYPES = [
  { value: "DIALOGUE_READING", label: "Hội thoại / bài đọc", color: "purple" },
  { value: "FILL_BLANK", label: "Điền chỗ trống", color: "blue" },
  { value: "MULTIPLE_CHOICE", label: "Trắc nghiệm", color: "geekblue" },
  { value: "REWRITE_ESSAY", label: "Viết lại câu / tự luận", color: "cyan" },
];

export const exerciseTypeInfo = (type) =>
  EXERCISE_TYPES.find((item) => item.value === type) || { value: type, label: type, color: "default" };

export const emptyItem = (type) => {
  if (type === "DIALOGUE_READING") return { speaker: "", text: "", translation: "", audioUrl: "" };
  if (type === "MULTIPLE_CHOICE") return { question: "", options: ["", "", "", ""], answer: "A", explanation: "" };
  if (type === "REWRITE_ESSAY") return { question: "", hint: "", answer: "", explanation: "" };
  return { question: "", answer: "", explanation: "" };
};

export const unitLabel = (unit) => (unit?.title ? `${unit.code}: ${unit.title}` : unit?.code || "");

export const findLesson = (book, lessonId) => {
  for (const unit of book?.units || []) {
    const lesson = unit.lessons.find((item) => item.id === lessonId);
    if (lesson) return { ...lesson, unit };
  }
  return null;
};

/** Gợi ý cho Unit mới: mã nối tiếp (bỏ qua các REVIEW) và trang bắt đầu sau Unit cuối. */
export const suggestUnit = (units = []) => {
  const numbered = units.filter((unit) => /^unit\b/i.test(unit.code)).length;
  const last = units[units.length - 1];
  return { code: `Unit ${numbered + 1}`, title: "", startPage: last ? last.startPage + 1 : 1 };
};

export const suggestLesson = (unit) => {
  const last = unit.lessons[unit.lessons.length - 1];
  const used = new Set(unit.lessons.map((lesson) => lesson.sectionTag));
  return {
    sectionTag: SECTION_TAGS.find((tag) => !used.has(tag)) || "",
    title: "",
    pdfPage: last ? (last.pdfEndPage ?? last.pdfPage) + 1 : unit.startPage,
  };
};

/** Trang của một mục: "10", hoặc "10–12" khi mục trải nhiều trang. */
export const lessonPages = (lesson) =>
  lesson.pdfEndPage > lesson.pdfPage ? `${lesson.pdfPage}–${lesson.pdfEndPage}` : String(lesson.pdfPage);

/** Một dòng tóm tắt cho mỗi câu / dòng hội thoại. */
export const itemSummary = (type, item) => {
  if (type === "DIALOGUE_READING") return item.speaker ? `${item.speaker}: ${item.text}` : item.text;
  return item.question;
};

export const answerText = (type, item) => {
  if (type === "DIALOGUE_READING") return item.translation;
  if (type === "MULTIPLE_CHOICE") {
    const option = item.options?.[LETTERS.indexOf(item.answer)];
    return option ? `${item.answer}. ${option}` : item.answer;
  }
  return item.answer;
};
