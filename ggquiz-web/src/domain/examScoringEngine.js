/**
 * Bộ máy tính điểm đề thi: nguồn duy nhất ở shared/rules/examScoringEngine.js (cùng bản với backend, nên điểm
 * xem trước trên web luôn bằng điểm máy chủ chấm). File này chỉ thêm bản dịch tên phần thi mặc định.
 */
import { t } from "../i18n";
import * as engine from "../../../shared/rules/examScoringEngine.js";

export {
  PART_MAX_POINTS,
  MANUAL_SCALE,
  normalizeType,
  round2,
  isManualQuestion,
  isCorrectAnswer,
  answerValue,
  isBlankAnswer,
  toTenScale,
  convertTenToPoints,
} from "../../../shared/rules/examScoringEngine.js";

const options = { partTitle: (number) => t("Phần {value}", { value: number }) };

export const buildScoreStructure = (questions) => engine.buildScoreStructure(questions, options);
export const scoreExam = (questions, answers, manualScores, overrides) =>
  engine.scoreExam(questions, answers, manualScores, overrides, options);
