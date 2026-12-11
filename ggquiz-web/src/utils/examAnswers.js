import {
  essayToPlainText,
  getFormat,
  isListeningFormat,
  isManualGradeFormat,
  isOpenFormat,
} from "./examFormats";

const RUBRICS = {
  speaking: [
    ["Phát âm & ngữ điệu", "Rõ âm cuối, đúng trọng âm, lên xuống giọng tự nhiên."],
    ["Độ trôi chảy tự nhiên", "Nói liền mạch, ít ngập ngừng, có từ nối giữa các ý."],
    ["Vốn từ vựng & cấu trúc ngữ pháp", "Dùng từ đúng chủ đề, đa dạng mẫu câu, ít lỗi."],
    ["Đúng trọng tâm & đảm bảo thời gian", "Trả lời đủ các ý đề hỏi trong thời lượng quy định."],
  ],
  writing: [
    ["Bố cục mạch lạc", "Có mở bài, thân bài, kết bài; mỗi đoạn một ý chính."],
    ["Từ vựng học thuật", "Chọn từ chính xác, trang trọng, hạn chế lặp từ."],
    ["Độ chính xác ngữ pháp", "Đúng thì, hòa hợp chủ vị, đa dạng câu đơn và câu phức."],
    ["Lập luận thuyết phục", "Luận điểm rõ ràng, có lý do và ví dụ cụ thể."],
  ],
  sentence_rewrite: [
    ["Giữ nguyên ý câu gốc", "Không thêm, bớt hay đổi nghĩa so với câu đã cho."],
    ["Đúng cấu trúc yêu cầu", "Dùng đúng từ gợi ý và phần mở đầu câu."],
    ["Độ chính xác ngữ pháp", "Kiểm tra thì, trật tự từ và dấu câu."],
  ],
  other: [
    ["Đọc kỹ yêu cầu", "Xác định từ khóa và dạng kiến thức câu hỏi kiểm tra."],
    ["Loại trừ phương án", "Bỏ các lựa chọn sai ngữ pháp hoặc không khớp ngữ cảnh."],
    ["Đối chiếu lại", "Đặt đáp án vào câu hoặc đoạn văn để kiểm tra tính hợp lý."],
  ],
};

const REQUESTS = {
  speaking:
    "Hãy soạn một bài nói mẫu đúng thời lượng đề yêu cầu, kèm dàn ý ngắn, các từ vựng và cấu trúc hay (có nghĩa tiếng Việt) và lưu ý phát âm, ngữ điệu.",
  writing:
    "Hãy soạn một bài viết mẫu đúng độ dài đề yêu cầu, kèm dàn ý, các từ vựng và cấu trúc nổi bật (có nghĩa tiếng Việt).",
  other: "Hãy đưa ra đáp án gợi ý và giải thích chi tiết bằng tiếng Việt.",
};

export function rubricFor(type) {
  return RUBRICS[getFormat(type).id] || RUBRICS.other;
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
      ? "Soạn bài nói mẫu"
      : format.id === "writing"
        ? "Soạn bài viết mẫu"
        : "Gợi ý đáp án";

  return [
    `${title} cho câu ${number}: ${prompt}`,
    "",
    `Đề thi: ${exam.title} (${exam.grade})`,
    `Dạng bài: ${format.shortLabel}`,
    instruction ? `Hướng dẫn chung: ${instruction}` : "",
    question.passage && question.passage !== instruction ? `Đoạn văn:\n${question.passage}` : "",
    question.meta?.starter ? `Gợi ý mở đầu: ${question.meta.starter}` : "",
    question.options?.length
      ? question.options.map((item) => `${item.key}. ${item.text}`).join("\n")
      : "",
    isListeningFormat(question.type)
      ? "Lưu ý: câu này dựa trên bài nghe, bạn không có tệp âm thanh nên hãy nói rõ giới hạn đó."
      : "",
    "",
    REQUESTS[format.id] || REQUESTS.other,
  ]
    .filter((line, index, lines) => line || lines[index - 1])
    .join("\n")
    .trim();
}
