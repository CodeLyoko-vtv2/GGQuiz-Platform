/**
 * Phiếu chấm một bài thi thật (hàm thuần túy).
 *
 * `grading` = { items: { [questionId]: { score (thang 10) | null, override?, comment,
 * inlineComments, voiceComment } }, overallComment } — cùng dạng máy chủ nhận và trả về.
 * Quy tắc tính điểm giống ggquiz-backend/domain/participantScoring.js.
 */
import {
  buildScoreStructure,
  isManualQuestion,
  scoreExam,
  toTenScale,
} from "./examScoringEngine";

export function emptyGradeItem() {
  return { score: null, override: false, comment: "", inlineComments: [], voiceComment: null };
}

export function gradeItemOf(grading, questionId) {
  return { ...emptyGradeItem(), ...grading?.items?.[String(questionId)] };
}

export function withGradeItem(grading, questionId, patch) {
  const id = String(questionId);
  return {
    ...grading,
    items: { ...grading?.items, [id]: { ...gradeItemOf(grading, id), ...patch } },
  };
}

/** Điểm để xem trước ngay khi giáo viên đang nhập. Thí sinh bỏ cuộc nhận 0 điểm. */
export function previewScore(questions, answers, grading, { quit = false } = {}) {
  if (quit) return scoreExam(questions, {});
  const manual = {};
  const overrides = {};
  (questions || []).forEach((question) => {
    const item = grading?.items?.[String(question.id)];
    if (!item || toTenScale(item.score) === null) return;
    if (isManualQuestion(question)) manual[question.id] = item.score;
    else if (item.override) overrides[question.id] = item.score;
  });
  return scoreExam(questions, answers, manual, overrides);
}

/** Trọng số điểm tối đa của từng câu cùng đề bài và phần chứa nó. */
export function weightsByQuestion(questions) {
  const weights = {};
  buildScoreStructure(questions).forEach((part) => {
    part.groups.forEach((group) => {
      group.questions.forEach((item) => {
        weights[String(item.id)] = {
          partTitle: part.title,
          partMax: part.maxScore,
          groupTitle: group.title,
          groupNumber: group.index + 1,
          groupSize: group.questions.length,
          groupMax: group.maxScore,
          questionMax: item.maxScore,
        };
      });
    });
  });
  return weights;
}

/** Điểm người chấm gõ vào ("7,5", "7.5", "") → số trong khoảng 0–10, hoặc null. */
export function parseTenInput(raw) {
  const text = String(raw ?? "").trim().replace(",", ".");
  return text === "" ? null : toTenScale(text);
}

/** Số gợi ý của Thần thú hộ mệnh có thể điền: câu chưa có điểm. */
export function countApplicableSuggestions(grading, suggestions) {
  return Object.keys(suggestions || {}).filter(
    (id) => gradeItemOf(grading, id).score === null && suggestions[id].score !== null
  ).length;
}

/** Điền điểm và nhận xét gợi ý vào những chỗ còn trống; không bao giờ ghi đè điểm đã nhập. */
export function applySuggestions(grading, suggestions, onlyId) {
  return Object.entries(suggestions || {}).reduce((next, [id, suggestion]) => {
    if (onlyId !== undefined && String(onlyId) !== id) return next;
    const item = gradeItemOf(next, id);
    const patch = {};
    // Bấm áp dụng riêng một câu thì thay điểm câu đó theo gợi ý
    if (item.score === null || onlyId !== undefined) patch.score = toTenScale(suggestion.score);
    if (!item.comment.trim()) patch.comment = suggestion.comment || "";
    return withGradeItem(next, id, patch);
  }, grading);
}
