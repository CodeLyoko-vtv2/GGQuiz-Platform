import {
  essayToPlainText,
  getFormat,
  isListeningFormat,
  isManualGradeFormat,
  isOpenFormat,
} from "./examFormats";
import { msg, t } from "../i18n";
import { gradeLabel } from "../domain/dataLabels";

const RUBRICS = {
  speaking: [
    [msg("Phát âm & ngữ điệu"), msg("Rõ âm cuối, đúng trọng âm, lên xuống giọng tự nhiên.")],
    [msg("Độ trôi chảy tự nhiên"), msg("Nói liền mạch, ít ngập ngừng, có từ nối giữa các ý.")],
    [msg("Vốn từ vựng & cấu trúc ngữ pháp"), msg("Dùng từ đúng chủ đề, đa dạng mẫu câu, ít lỗi.")],
    [msg("Đúng trọng tâm & đảm bảo thời gian"), msg("Trả lời đủ các ý đề hỏi trong thời lượng quy định.")],
  ],
  writing: [
    [msg("Bố cục mạch lạc"), msg("Có mở bài, thân bài, kết bài; mỗi đoạn một ý chính.")],
    [msg("Từ vựng học thuật"), msg("Chọn từ chính xác, trang trọng, hạn chế lặp từ.")],
    [msg("Độ chính xác ngữ pháp"), msg("Đúng thì, hòa hợp chủ vị, đa dạng câu đơn và câu phức.")],
    [msg("Lập luận thuyết phục"), msg("Luận điểm rõ ràng, có lý do và ví dụ cụ thể.")],
  ],
  sentence_rewrite: [
    [msg("Giữ nguyên ý câu gốc"), msg("Không thêm, bớt hay đổi nghĩa so với câu đã cho.")],
    [msg("Đúng cấu trúc yêu cầu"), msg("Dùng đúng từ gợi ý và phần mở đầu câu.")],
    [msg("Độ chính xác ngữ pháp"), msg("Kiểm tra thì, trật tự từ và dấu câu.")],
  ],
  other: [
    [msg("Đọc kỹ yêu cầu"), msg("Xác định từ khóa và dạng kiến thức câu hỏi kiểm tra.")],
    [msg("Loại trừ phương án"), msg("Bỏ các lựa chọn sai ngữ pháp hoặc không khớp ngữ cảnh.")],
    [msg("Đối chiếu lại"), msg("Đặt đáp án vào câu hoặc đoạn văn để kiểm tra tính hợp lý.")],
  ],
};

const REQUESTS = {
  get speaking() {
    return t("Hãy soạn một bài nói mẫu đúng thời lượng đề yêu cầu, kèm dàn ý ngắn, các từ vựng và cấu trúc hay (có nghĩa tiếng Việt) và lưu ý phát âm, ngữ điệu.");
  },
  get writing() {
    return t("Hãy soạn một bài viết mẫu đúng độ dài đề yêu cầu, kèm dàn ý, các từ vựng và cấu trúc nổi bật (có nghĩa tiếng Việt).");
  },
  get other() { return t("Hãy đưa ra đáp án gợi ý và giải thích chi tiết bằng tiếng Việt."); },
};

export function rubricFor(type) {
  const rows = RUBRICS[getFormat(type).id] || RUBRICS.other;
  return rows.map((row) => row.map((text) => t(text)));
}

/** Đáp án tác giả đã nhập; chuỗi rỗng nếu không có. */
export function answerText(question) {
  const key = String(question.correctKey || "").trim();
  if (question.options?.length) {
    const option = question.options.find((item) => item.key === key);
    return option ? `${option.key}. ${option.text}` : "";
  }
  return key;
}

/** Câu cần khung tiêu chí chấm: tự luận mở, hoặc tác giả chưa nhập đáp án lẫn lời giải. */
export function needsRubric(question) {
  if (isOpenFormat(question.type)) return true;
  return !answerText(question) && !String(question.explanation || "").trim();
}

/** Đề gồm toàn câu thực hành chấm tay (VD: TOEIC Speaking & Writing). */
export function isPracticeOnlyExam(questions) {
  const list = Array.isArray(questions) ? questions : [];
  return (
    list.length > 0 &&
    list.every((item) => isManualGradeFormat(item.type)) &&
    list.some(needsRubric)
  );
}

export function buildSampleAnswerPrompt({ question, number, exam, instruction }) {
  const format = getFormat(question.type);
  const prompt = essayToPlainText(question.prompt);
  const title =
    format.id === "speaking"
      ? t("Soạn bài nói mẫu")
      : format.id === "writing"
        ? t("Soạn bài viết mẫu")
        : t("Gợi ý đáp án");

  return [
    t("{title} cho câu {number}: {prompt}", { title, number, prompt }),
    "",
    gradeLabel(exam.grade) ? t("Bí kíp: {title} ({grade})", { title: exam.title, grade: gradeLabel(exam.grade) }) : t("Bí kíp: {title}", { title: exam.title }),
    t("Dạng bài: {shortLabel}", { shortLabel: format.shortLabel }),
    instruction ? t("Hướng dẫn chung: {instruction}", { instruction }) : "",
    question.passage && question.passage !== instruction ? t("Đoạn văn:\n{passage}", { passage: question.passage }) : "",
    question.meta?.starter ? t("Gợi ý mở đầu: {starter}", { starter: question.meta.starter }) : "",
    question.options?.length
      ? question.options.map((item) => `${item.key}. ${item.text}`).join("\n")
      : "",
    isListeningFormat(question.type)
      ? t("Lưu ý: câu này dựa trên bài nghe, bạn không có tệp âm thanh nên hãy nói rõ giới hạn đó.")
      : "",
    "",
    REQUESTS[format.id] || REQUESTS.other,
  ]
    .filter((line, index, lines) => line || lines[index - 1])
    .join("\n")
    .trim();
}
