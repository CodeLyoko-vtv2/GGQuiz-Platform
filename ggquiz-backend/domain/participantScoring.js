/**
 * Quy tắc điểm của một bài nộp thi thật (hàm thuần túy).
 *
 * `grading.items[questionId]` = { score (thang 10) | null, override?, comment, ... }:
 *  - câu chấm tay: score là điểm giáo viên (hoặc Thần thú hộ mệnh) nhập;
 *  - câu tự động: chỉ tính score khi override = true (giáo viên chấm lại sau phúc khảo).
 */
const { scoreExam, isManualQuestion, toTenScale, PART_MAX_POINTS } = require("./examScoringEngine");

function manualScoresFrom(questions, grading) {
  const manual = {};
  const overrides = {};
  const items = grading?.items || {};
  (questions || []).forEach((question) => {
    const item = items[String(question.id)];
    if (!item || toTenScale(item.score) === null) return;
    if (isManualQuestion(question)) manual[question.id] = item.score;
    else if (item.override) overrides[question.id] = item.score;
  });
  return { manual, overrides };
}

/** Kết quả của một bài nộp. Thí sinh bỏ cuộc nhận 0 điểm và không cần chấm. */
function scoreSubmission(questions, answers, grading, { quit = false } = {}) {
  if (quit) return scoreExam(questions, {});
  const { manual, overrides } = manualScoresFrom(questions, grading);
  return scoreExam(questions, answers, manual, overrides);
}

/** Bản chụp điểm lưu kèm kết quả đã công bố (điểm chính thức). */
function breakdownOf(result) {
  return {
    total: result.total,
    maxScore: PART_MAX_POINTS,
    autoScore: result.autoScore,
    manualScore: result.manualScore,
    parts: result.parts.map((part) => ({
      title: part.title,
      score: part.score,
      autoScore: part.autoScore,
      manualScore: part.manualScore,
    })),
  };
}

module.exports = { manualScoresFrom, scoreSubmission, breakdownOf };
