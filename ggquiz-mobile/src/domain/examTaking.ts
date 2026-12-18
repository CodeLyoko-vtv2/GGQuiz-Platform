// Luật làm bài thi thử trên điện thoại (thuần, test được bằng node:test).
// Điểm do MÁY CHỦ chấm; ở đây chỉ quyết định dạng câu nào làm được trên điện thoại và đếm câu chưa trả lời.
import { isBlankAnswer, normalizeType } from "../../../shared/rules/examScoringEngine.js";

export type Answerable = { id: number; type: string; options?: { key: string; text: string }[] };

/** Trắc nghiệm một lựa chọn: có sẵn danh sách đáp án. */
export const isChoiceQuestion = (q: Answerable) => Array.isArray(q.options) && q.options.length > 0;

/** Dạng cần micro (Nói) chưa hỗ trợ trên mobile: bỏ qua, không tính vào "chưa trả lời". */
export const isUnsupportedOnMobile = (q: Answerable) => normalizeType(q.type) === "speaking";

export const isTextQuestion = (q: Answerable) => !isChoiceQuestion(q) && !isUnsupportedOnMobile(q);

export function unansweredIds(questions: Answerable[], answers: Record<string, string>): number[] {
  return questions.filter((q) => !isUnsupportedOnMobile(q) && isBlankAnswer(answers[String(q.id)])).map((q) => q.id);
}

/** Gửi lên máy chủ: bỏ câu trống và câu chưa hỗ trợ. */
export function answersPayload(questions: Answerable[], answers: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const q of questions) {
    if (isUnsupportedOnMobile(q)) continue;
    const value = answers[String(q.id)];
    if (!isBlankAnswer(value)) out[String(q.id)] = value;
  }
  return out;
}
