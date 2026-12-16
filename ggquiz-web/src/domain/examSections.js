/**
 * Câu hỏi đã lưu của một bí kíp → cấu trúc Phần thi → Đề bài → nội dung soạn bằng chữ ("Câu 1: ...") của form
 * "Tạo bí kíp", để "Chỉnh sửa bí kíp" dùng đúng form đó. Hàm thuần túy (không import i18n): chạy được trong Node.
 * Nội dung sinh ra phải đọc ngược lại đúng như cũ bằng parseSmartExam (xem test/examSections.test.js).
 */

import { expandSection } from "../utils/parseSmartExam.js";

export const FORMAT_IDS = [
  "mcq",
  "pronunciation",
  "cloze",
  "reading",
  "listening_tf",
  "listening_mcq",
  "word_form",
  "sentence_rewrite",
  "writing",
  "speaking",
];

const OPEN_FORMATS = new Set(["word_form", "sentence_rewrite", "writing", "speaking"]);
const PASSAGE_FORMATS = new Set(["cloze", "reading"]);

/** Tên dạng cũ ("standard", "listening") → dạng hiện tại; dạng lạ là trắc nghiệm. */
export function normalizeFormatId(type) {
  const raw = String(type || "").toLowerCase();
  if (raw === "standard") return "mcq";
  if (raw === "listening") return "listening_mcq";
  return FORMAT_IDS.includes(raw) ? raw : "mcq";
}

const text = (value) => String(value ?? "").trim();

function choiceBlock(question, number) {
  const prompt = text(question.prompt);
  // Câu chỉ có số chỗ trống, VD "(10)" của dạng Đọc điền từ: viết "Câu 10:" để trình đọc tạo lại đúng "(10)"
  const blank = /^\((\d+)\)$/.exec(prompt);
  const lines = [blank ? `Câu ${blank[1]}:` : `Câu ${number}: ${prompt}`];
  (question.options || []).forEach((option) => {
    const mark = option.key === question.correctKey ? "*" : "";
    lines.push(`${option.key}. ${text(option.text)}${mark}`);
  });
  const explanation = text(question.explanation);
  if (explanation) lines.push(`** ${explanation}`);
  return lines.join("\n");
}

function openBlock(question, number) {
  const lines = [`Câu ${number}: ${text(question.prompt)}`];
  const starter = text(question.meta?.starter);
  const answer = text(question.correctKey);
  const explanation = text(question.explanation);
  if (starter) lines.push(`Gợi ý: ${starter}`);
  // Không có lời giải thì ghi đáp án theo mẫu hướng dẫn ("** đáp án"); có lời giải thì tách hai dòng rõ ràng
  if (answer && !explanation) lines.push(`** ${answer}`);
  else {
    if (answer) lines.push(`Đáp án: ${answer}`);
    if (explanation) lines.push(`** ${explanation}`);
  }
  return lines.join("\n");
}

/** Nội dung soạn bằng chữ của một câu (đánh số `number`). */
export function questionToText(question, number) {
  return OPEN_FORMATS.has(normalizeFormatId(question.type))
    ? openBlock(question, number)
    : choiceBlock(question, number);
}

const sectionKeyOf = (question) => {
  const meta = question.meta || {};
  return meta.sectionId ? `id:${meta.sectionId}` : `title:${text(meta.sectionTitle)}`;
};

const taskKeyOf = (question) => {
  const meta = question.meta || {};
  if (meta.taskId) return `id:${meta.taskId}`;
  return [
    normalizeFormatId(question.type),
    text(meta.instruction),
    text(question.passage),
    question.audioUrl || "",
  ].join("\u0001");
};

/**
 * @param {object[]} questions câu hỏi theo thứ tự đã lưu
 * @param {{ makeId?: (prefix: string) => string, fallbackTitle?: (index: number) => string }} options
 * @returns {{ id, sectionTitle, tasks: { id, type, instruction, body, audioUrl }[] }[]}
 */
export function questionsToSections(questions, { makeId, fallbackTitle = () => "" } = {}) {
  let counter = 0;
  const nextId = makeId || ((prefix) => `${prefix}-edit-${(counter += 1)}`);
  const sections = [];
  let number = 0;

  (questions || []).forEach((question) => {
    const meta = question.meta || {};
    const sectionKey = sectionKeyOf(question);
    let section = sections[sections.length - 1];
    if (!section || section.key !== sectionKey) {
      section = { key: sectionKey, id: meta.sectionId || nextId("sec"), sectionTitle: text(meta.sectionTitle), tasks: [] };
      sections.push(section);
    }

    const taskKey = taskKeyOf(question);
    let task = section.tasks[section.tasks.length - 1];
    if (!task || task.key !== taskKey) {
      const type = normalizeFormatId(question.type);
      const instruction = text(meta.instruction);
      const passage = PASSAGE_FORMATS.has(type) ? text(question.passage) : "";
      task = {
        key: taskKey,
        id: meta.taskId || nextId("task"),
        type,
        instruction,
        // Không có đoạn văn riêng thì "Đề bài chung" được dùng làm đoạn văn (expandSection), nên không chép lại
        passage: passage && passage !== instruction ? passage : "",
        audioUrl: question.audioUrl || null,
        blocks: [],
      };
      section.tasks.push(task);
    }
    number += 1;
    task.blocks.push(questionToText(question, number));
  });

  return sections.map((section, index) => ({
    id: section.id,
    sectionTitle: section.sectionTitle || fallbackTitle(index),
    tasks: section.tasks.map((task) => ({
      id: task.id,
      type: task.type,
      instruction: task.instruction,
      body: [task.passage, ...task.blocks].filter(Boolean).join("\n\n"),
      audioUrl: task.audioUrl,
    })),
  }));
}

const sameOptions = (a = [], b = []) =>
  a.length === b.length && a.every((option, index) => option.key === b[index].key && text(option.text) === text(b[index].text));

function sameQuestion(before, after) {
  const type = normalizeFormatId(before.type);
  return (
    type === normalizeFormatId(after.type) &&
    text(before.prompt) === text(after.prompt) &&
    sameOptions(before.options, after.options) &&
    text(before.correctKey) === text(after.correctKey) &&
    text(before.explanation) === text(after.explanation) &&
    text(before.meta?.starter) === text(after.meta?.starter) &&
    (!PASSAGE_FORMATS.has(type) || text(before.passage) === text(after.passage)) &&
    (before.audioUrl || null) === (after.audioUrl || null)
  );
}

/**
 * Số thứ tự (từ 1) các câu mà nội dung soạn bằng chữ không đọc lại được y như cũ (đề do AI soạn có thể có
 * dòng trông giống đáp án "A. ..."). Trang chỉnh sửa báo các câu này để người dùng kiểm tra trước khi lưu.
 */
export function findTextMismatches(questions, sections) {
  const rebuilt = sections.flatMap((section) => expandSection(section));
  const list = questions || [];
  const mismatched = [];
  const length = Math.max(list.length, rebuilt.length);
  for (let index = 0; index < length; index += 1) {
    if (!list[index] || !rebuilt[index] || !sameQuestion(list[index], rebuilt[index])) mismatched.push(index + 1);
  }
  return mismatched;
}
