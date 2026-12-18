// Điều kiện hoàn thành của từng loại chặng hành trang, để hiển thị. Luật thật (và việc xác thực) nằm ở backend
// domain/stageCompletion.js: đổi cả hai.
import { msg, t } from "../i18n";

export const EXAM_PASS_SCORE = 8;

const REQUIREMENTS = {
  STUDY_SET: msg("Học hết 100% bộ thẻ (chế độ duyệt từ vựng hoặc phân loại cơ bản)"),
  SET_GAME: msg("Giành chiến thắng trong trò chơi này"),
  EXAM: msg("Thi thử đạt từ {score} điểm trở lên"),
  TEXTBOOK: msg("Đọc tới trang cuối cùng (đích) của chặng, lật qua ít nhất nửa số trang"),
  BOOKSHELF: msg("Đọc hết một cuốn sách trên kệ"),
};

/** Câu điều kiện đã dịch của một chặng; chặng "flashcards" cũ tính như học hết bộ thẻ. */
export function stageRequirement(item) {
  if (item.itemType === "SET_GAME" && item.gameId === "flashcards") return t(REQUIREMENTS.STUDY_SET);
  const text = REQUIREMENTS[item.itemType];
  return text ? t(text, { score: EXAM_PASS_SCORE.toFixed(1) }) : "";
}
