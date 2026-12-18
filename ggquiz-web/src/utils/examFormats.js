import { t } from "../i18n";
import { normalizeFormatId } from "../domain/examSections";

export const DEFAULT_FORMAT = "mcq";

// label: tên trong form soạn (có số thứ tự); name: tên đầy đủ không số (Dạng câu của Tạo tự động); shortLabel: nhãn ngắn
export const EXAM_FORMATS = [
  {
    id: "mcq",
    get name() { return t("Trắc nghiệm thông thường"); },
    get label() { return t("1. Trắc nghiệm thông thường"); },
    get shortLabel() { return t("Trắc nghiệm"); },
    hasOptions: 4,
    hasPassage: false,
    hasAudio: false,
    richPrompt: false,
  },
  {
    id: "pronunciation",
    get name() { return t("Trắc nghiệm phát âm"); },
    get label() { return t("2. Trắc nghiệm phát âm"); },
    get shortLabel() { return t("Phát âm"); },
    hasOptions: 4,
    hasPassage: false,
    hasAudio: false,
    richPrompt: false,
  },
  {
    id: "cloze",
    get name() { return t("Đọc điền từ"); },
    get label() { return t("3. Đọc điền từ"); },
    get shortLabel() { return t("Đọc điền từ"); },
    hasOptions: 4,
    hasPassage: true,
    hasAudio: false,
    richPrompt: false,
  },
  {
    id: "reading",
    get name() { return t("Đọc hiểu"); },
    get label() { return t("4. Đọc hiểu"); },
    get shortLabel() { return t("Đọc hiểu"); },
    hasOptions: 4,
    hasPassage: true,
    hasAudio: false,
    richPrompt: false,
  },
  {
    id: "listening_tf",
    get name() { return t("Nghe True/False"); },
    get label() { return t("5. Nghe True/False"); },
    get shortLabel() { return t("Nghe Đ/S"); },
    hasOptions: 2,
    hasPassage: false,
    hasAudio: true,
    richPrompt: false,
  },
  {
    id: "listening_mcq",
    get name() { return t("Nghe trắc nghiệm"); },
    get label() { return t("6. Nghe trắc nghiệm"); },
    shortLabel: "Nghe TN",
    hasOptions: 4,
    hasPassage: false,
    hasAudio: true,
    richPrompt: false,
  },
  {
    id: "word_form",
    get name() { return t("Điền từ"); },
    get label() { return t("7. Điền từ"); },
    get shortLabel() { return t("Điền từ"); },
    hasOptions: 0,
    hasPassage: false,
    hasAudio: false,
    richPrompt: false,
  },
  {
    id: "sentence_rewrite",
    get name() { return t("Viết câu"); },
    get label() { return t("8. Viết câu"); },
    get shortLabel() { return t("Viết câu"); },
    hasOptions: 0,
    hasPassage: false,
    hasAudio: false,
    richPrompt: false,
  },
  {
    id: "writing",
    get name() { return t("Viết luận"); },
    get label() { return t("9. Viết luận"); },
    get shortLabel() { return t("Viết"); },
    hasOptions: 0,
    hasPassage: false,
    hasAudio: false,
    richPrompt: true,
  },
  {
    id: "speaking",
    get name() { return t("Nói"); },
    get label() { return t("10. Nói"); },
    get shortLabel() { return t("Nói"); },
    hasOptions: 0,
    hasPassage: false,
    hasAudio: false,
    richPrompt: true,
  },
];

const FORMAT_MAP = new Map(EXAM_FORMATS.map((item) => [item.id, item]));

export function getFormat(type) {
  return FORMAT_MAP.get(normalizeFormat(type)) || FORMAT_MAP.get(DEFAULT_FORMAT);
}

export function normalizeFormat(type) {
  return normalizeFormatId(type);
}

export function isChoiceFormat(type) {
  return getFormat(type).hasOptions > 0;
}

export function isPassageFormat(type) {
  return getFormat(type).hasPassage;
}

export function isListeningFormat(type) {
  return getFormat(type).hasAudio;
}

export function isOpenFormat(type) {
  const id = normalizeFormat(type);
  return id === "writing" || id === "speaking";
}

export function isManualGradeFormat(type) {
  const id = normalizeFormat(type);
  return id === "sentence_rewrite" || id === "writing" || id === "speaking";
}

export function examIsManualReview(questions) {
  const list = Array.isArray(questions) ? questions : [];
  return list.length > 0 && list.every((item) => isManualGradeFormat(item.type));
}

export function summarizeSubmission(answers) {
  let words = 0;
  let audioCount = 0;
  Object.values(answers || {}).forEach((value) => {
    if (value && typeof value === "object" && (value.dataUrl || value.blobUrl)) {
      audioCount += 1;
      return;
    }
    const text = stripHtml(String(value || ""));
    if (text) words += text.split(/\s+/).filter(Boolean).length;
  });
  return { words, audioCount };
}

export function essayToPlainText(value) {
  return String(value || "")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function stripHtml(value) {
  return String(value || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function scoreAutoExam(questions, answers) {
  let correct = 0;
  let autoTotal = 0;
  (questions || []).forEach((question) => {
    if (isManualGradeFormat(question.type)) return;
    autoTotal += 1;
    const raw = answers?.[question.id];
    const given = typeof raw === "object" ? "" : String(raw || "").trim();
    const key = String(question.correctKey || "").trim();
    if (!key || !given) return;
    if (question.type === "word_form") {
      if (given.toLowerCase() === key.toLowerCase()) correct += 1;
      return;
    }
    if (given === key) correct += 1;
  });
  return { correct, autoTotal, maxScore: autoTotal };
}

export function formatSubmitTime(date = new Date()) {
  const value = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(value.getTime())) return "—";
  const hh = String(value.getHours()).padStart(2, "0");
  const mm = String(value.getMinutes()).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const month = String(value.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} - ${day}/${month}/${value.getFullYear()}`;
}

export function formatWorkDuration(seconds) {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  if (safe < 60) return t("{safe} giây", { safe });
  return t("{round} phút", { round: Math.round(safe / 60) });
}

export function submissionLengthLabel(answers) {
  const { words, audioCount } = summarizeSubmission(answers);
  if (audioCount > 0 && words > 0) return t("{words} từ / {audioCount} file ghi âm", { words, audioCount });
  if (audioCount > 0) return t("{audioCount} file ghi âm", { audioCount });
  return t("{words} từ", { words });
}

export function sanitizeHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/\son\w+=("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

function defaultOptions(count) {
  if (count === 2) {
    return [
      { key: "A", text: "True" },
      { key: "B", text: "False" },
    ];
  }
  if (count === 4) {
    return ["A", "B", "C", "D"].map((key) => ({ key, text: "" }));
  }
  return [];
}

export function createEmptyQuestion(type = DEFAULT_FORMAT) {
  const format = getFormat(type);
  const options = defaultOptions(format.hasOptions);
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    prompt: "",
    type: format.id,
    audioUrl: null,
    passage: "",
    options,
    correctKey: options[0]?.key || "",
    explanation: "",
    meta: { starter: "", expectedAnswer: "", sectionTitle: "", instruction: "" },
  };
}

function nextId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyTask(type = DEFAULT_FORMAT) {
  return {
    id: nextId("task"),
    type: getFormat(type).id,
    instruction: "",
    body: "",
    audioUrl: null,
  };
}

export function createEmptySection(type = DEFAULT_FORMAT) {
  return {
    id: nextId("sec"),
    sectionTitle: "",
    tasks: [createEmptyTask(type)],
  };
}

export function applyFormatChange(task, type) {
  return {
    ...task,
    type: getFormat(type).id,
  };
}

export function sectionTasks(section) {
  if (Array.isArray(section?.tasks) && section.tasks.length > 0) {
    return section.tasks;
  }
  return [
    {
      id: section?.id || nextId("task"),
      type: section?.type || DEFAULT_FORMAT,
      instruction: section?.instruction || "",
      body: section?.body || "",
      audioUrl: section?.audioUrl || null,
    },
  ];
}

export function sectionKey(question) {
  const meta = question?.meta || {};
  if (meta.taskId) return String(meta.taskId);
  return [
    meta.sectionId || "",
    normalizeFormat(question?.type),
    meta.sectionTitle || "",
    meta.instruction || "",
    question?.passage || "",
    question?.audioUrl || "",
  ].join("\u0001");
}

export function groupExamQuestions(questions) {
  const groups = [];
  (questions || []).forEach((question, index) => {
    const type = normalizeFormat(question.type);
    const key = sectionKey(question);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push({ question, index });
      return;
    }

    const sectionTitle = question.meta?.sectionTitle || "";
    groups.push({
      id: `grp-${question.id}`,
      key,
      type,
      passage: String(question.passage || "").trim(),
      audioUrl: question.audioUrl || "",
      sectionTitle,
      showSectionTitle: Boolean(sectionTitle) && sectionTitle !== last?.sectionTitle,
      instruction: question.meta?.instruction || "",
      items: [{ question, index }],
    });
  });
  return groups;
}

export const SMART_HINTS = {
  get mcq() {
    return t("Cấu trúc:\nCâu 1: [Nội dung câu hỏi]\nA. [Đáp án]\nB. [Đáp án đúng]*\nC. [Đáp án]\nD. [Đáp án]\n** [Lời giải]\n\nVí dụ:\nCâu 1: Choose the best answer to complete the sentence.\nA. go\nB. goes*\nC. going\nD. gone\n** Chủ ngữ số ít đi với \"goes\".");
  },
  get pronunciation() {
    return t("Cấu trúc:\nCâu 1: A. [từ 1]    B. [từ 2]    C. [từ 3]    D. [từ đúng]*\n\nVí dụ:\nCâu 1: A. dedicated    B. animation    C. sales    D. general*");
  },
  get cloze() {
    return t("Cấu trúc:\n[Đoạn văn có chỗ trống (10), (11)...]\nCâu 10: A. [đáp án]*    B. [đáp án]    C. [đáp án]    D. [đáp án]\n** [Lời giải]\n\nVí dụ:\nDán đoạn văn có chỗ trống (10), (11)... rồi:\nCâu 10: A. inspiring*    B. inspiration    C. inspire    D. inspirationally\n** inspiring phù hợp vị trí tính từ.");
  },
  get reading() {
    return t("Cấu trúc:\n[Đoạn đọc hiểu]\nCâu 1: [Câu hỏi]\nA. [Đáp án]\nB. [Đáp án đúng]*\nC. [Đáp án]\nD. [Đáp án]\n\nVí dụ:\nThe library is a quiet place for students to read.\nCâu 1: Which is the best title?\nA. A noisy market\nB. A quiet library*\nC. A football match\nD. A cooking class");
  },
  get listening_tf() {
    return t("Cấu trúc:\nCâu 1: [Câu nhận định]\nA. True*\nB. False\n\nVí dụ:\nCâu 1: The New Year begins after midnight on December 31st.\nA. True*\nB. False");
  },
  get listening_mcq() {
    return t("Cấu trúc:\nCâu 1: [Câu hỏi sau khi nghe]\nA. [Đáp án]\nB. [Đáp án đúng]*\nC. [Đáp án]\nD. [Đáp án]\n\nVí dụ:\nCâu 1: Which benefit is mentioned?\nA. Option A\nB. Option B*\nC. Option C\nD. Option D");
  },
  get word_form() {
    return t("Cấu trúc:\nCâu 1: [Câu có chỗ trống __________] ([TỪ GỐC])\n** [dạng từ đúng]\n\nVí dụ:\nCâu 1: Developing __________ thinking skills is essential. (CRITIC)\n** critical");
  },
  get sentence_rewrite() {
    return t("Cấu trúc:\nCâu 1: [Câu gốc / ý cần viết lại] ([TỪ GỢI Ý])\nGợi ý: [phần bắt đầu câu]\n** [câu viết lại hoàn chỉnh]\n\nVí dụ:\nCâu 1: Our classroom is hot. I don't like our classroom. (BECAUSE)\nGợi ý: I don't like\n** I don't like our classroom because it is hot.");
  },
  get writing() {
    return t("Cấu trúc:\nCâu 1: [Đề bài / chủ đề viết luận, kèm yêu cầu độ dài nếu có]\n\nVí dụ:\nCâu 1: Write a paragraph (120-150 words) about your last holiday.");
  },
  get speaking() {
    return t("Cấu trúc:\nCâu 1: [Đề bài nói / tình huống, kèm thời lượng gợi ý]\n\nVí dụ:\nCâu 1: Introduce yourself and talk about your favorite subject (1-2 minutes).");
  },
};
