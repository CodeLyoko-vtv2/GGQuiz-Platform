/**
 * Bộ máy tính điểm đề thi (thang 10 phân cấp). Chỉ gồm hàm thuần túy: không đọc DB, không gọi mạng.
 *
 *   Phần thi (Part)  : luôn có tối đa 10 điểm
 *     └ Đề bài       : 10 / số đề bài trong phần
 *         └ Câu hỏi  : điểm đề bài / số câu trong đề bài
 *
 *   Điểm tổng kết = tổng điểm các phần / số phần.
 *
 * Câu không có đáp án cố định (viết câu, viết luận, nói, hoặc câu chưa nhập đáp án) được chấm theo
 * thang 10 rồi quy đổi: điểm đạt = (điểm thang 10 / 10) × điểm tối đa thực tế của câu.
 *
 * Bản dùng trên web nằm ở ggquiz-web/src/domain/examScoringEngine.js — sửa công thức phải sửa cả hai.
 */

const PART_MAX_POINTS = 10;
const MANUAL_SCALE = 10;

const MANUAL_TYPES = new Set(["writing", "speaking", "sentence_rewrite"]);

function normalizeType(type) {
  const raw = String(type || "").toLowerCase();
  if (raw === "standard" || !raw) return "mcq";
  if (raw === "listening") return "listening_mcq";
  return raw;
}

function metaOf(question) {
  return question?.meta && typeof question.meta === "object" ? question.meta : {};
}

/** Làm tròn 2 chữ số thập phân (có bù sai số dấu phẩy động, ví dụ 1.005 → 1.01). */
function round2(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.round(number * 100 + 1e-9) / 100;
}

/** Câu phải chấm tay (hoặc Thần thú hộ mệnh chấm): tự luận, nói, viết câu, hoặc không có đáp án cố định. */
function isManualQuestion(question) {
  if (MANUAL_TYPES.has(normalizeType(question?.type))) return true;
  return !String(question?.correctKey || "").trim();
}

/** Nội dung câu trả lời dạng chuỗi, chấp nhận "A", { value } (đã lưu) hoặc { dataUrl } (bản ghi âm). */
function answerValue(answers, questionId) {
  const raw = answers?.[questionId] ?? answers?.[String(questionId)];
  if (raw == null) return "";
  if (typeof raw === "object") return String(raw.value ?? raw.dataUrl ?? "");
  return String(raw);
}

function isBlankAnswer(value) {
  const text = String(value || "");
  if (text.startsWith("data:audio")) return false;
  return !text
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();
}

function isCorrectAnswer(question, given) {
  const expected = String(question?.correctKey || "").trim();
  const value = String(given || "").trim();
  if (!expected || !value) return false;
  const hasOptions = Array.isArray(question.options) && question.options.length > 0;
  return hasOptions
    ? value.toUpperCase() === expected.toUpperCase()
    : value.toLowerCase() === expected.toLowerCase();
}

/** Điểm thang 10 hợp lệ (0–10), hoặc null nếu chưa chấm / không phải số. */
function toTenScale(score10) {
  if (score10 === null || score10 === undefined || score10 === "") return null;
  const number = Number(score10);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(MANUAL_SCALE, number));
}

/** Quy đổi điểm thang 10 sang điểm thực tế của câu. Trả về null nếu chưa chấm. */
function convertTenToPoints(score10, maxPoints) {
  const ten = toTenScale(score10);
  if (ten === null) return null;
  const max = Number(maxPoints);
  if (!Number.isFinite(max) || max <= 0) return 0;
  return (ten / MANUAL_SCALE) * max;
}

function partKeyOf(question) {
  const meta = metaOf(question);
  return String(meta.sectionId || meta.sectionTitle || "default");
}

// Đề thi soạn bằng trình soạn đề luôn có taskId; đề cũ thì gom các câu liền nhau cùng thể thức/đoạn/âm thanh
function groupKeyOf(question) {
  const meta = metaOf(question);
  if (meta.taskId) return `task:${meta.taskId}`;
  return [
    "run",
    normalizeType(question?.type),
    meta.instruction || "",
    question?.passage || "",
    question?.audioUrl || "",
  ].join("\u0001");
}

/**
 * Chia đề thành Phần → Đề bài → Câu kèm trọng số điểm tối đa của từng cấp.
 * Đề rỗng cho ra danh sách phần rỗng (không bao giờ chia cho 0).
 */
function buildScoreStructure(questions) {
  const parts = [];
  const partByKey = new Map();

  (Array.isArray(questions) ? questions : []).forEach((question, index) => {
    if (!question) return;
    const partKey = partKeyOf(question);
    let part = partByKey.get(partKey);
    if (!part) {
      part = {
        key: partKey,
        title: String(metaOf(question).sectionTitle || "").trim(),
        groups: [],
        taskGroups: new Map(),
      };
      partByKey.set(partKey, part);
      parts.push(part);
    }

    const groupKey = groupKeyOf(question);
    const last = part.groups[part.groups.length - 1];
    // Cùng taskId thì chung một đề bài dù không đứng liền nhau
    let group = groupKey.startsWith("task:")
      ? part.taskGroups.get(groupKey)
      : last?.key === groupKey
        ? last
        : null;
    if (!group) {
      group = {
        key: groupKey,
        title: String(metaOf(question).instruction || "").trim(),
        items: [],
      };
      part.groups.push(group);
      if (groupKey.startsWith("task:")) part.taskGroups.set(groupKey, group);
    }
    group.items.push({ question, index });
  });

  return parts.map((part, partIndex) => {
    const groupMax = part.groups.length ? PART_MAX_POINTS / part.groups.length : 0;
    return {
      key: part.key,
      index: partIndex,
      title: part.title || `Phần ${partIndex + 1}`,
      maxScore: PART_MAX_POINTS,
      groups: part.groups.map((group, groupIndex) => ({
        key: group.key,
        index: groupIndex,
        title: group.title,
        maxScore: groupMax,
        questions: group.items.map(({ question, index }) => ({
          id: question.id,
          number: index + 1,
          question,
          isManual: isManualQuestion(question),
          maxScore: group.items.length ? groupMax / group.items.length : 0,
        })),
      })),
    };
  });
}

/**
 * Chấm toàn bài.
 *
 * @param {Array} questions  câu hỏi (kèm correctKey)
 * @param {Object} answers   { [questionId]: "A" | { value } | { dataUrl } }
 * @param {Object} manualScores  { [questionId]: điểm thang 10 } cho câu chấm tay
 * @param {Object} overrides     { [questionId]: điểm thang 10 } giáo viên chấm lại câu tự động (phúc khảo)
 *
 * Câu chấm tay đã trả lời nhưng chưa có điểm được đánh dấu `pending` (tạm tính 0 điểm).
 * Câu chấm tay bỏ trống và chưa nhập điểm tính 0 điểm, không phải chờ chấm.
 */
function scoreExam(questions, answers = {}, manualScores = {}, overrides = {}) {
  const structure = buildScoreStructure(questions);
  const byQuestion = {};
  let autoSum = 0;
  let manualSum = 0;
  let totalSum = 0;
  let correctCount = 0;
  let autoCount = 0;
  let manualCount = 0;
  let pendingCount = 0;

  const parts = structure.map((part) => {
    let partAuto = 0;
    let partManual = 0;
    let partPending = 0;

    const groups = part.groups.map((group) => {
      let groupScore = 0;
      let groupPending = 0;

      const items = group.questions.map((item) => {
        const given = answerValue(answers, item.id);
        const answered = !isBlankAnswer(given);
        const result = {
          id: item.id,
          number: item.number,
          partIndex: part.index,
          groupIndex: group.index,
          isManual: item.isManual,
          answered,
          maxScore: item.maxScore,
          isCorrect: null,
          score10: null,
          earned: 0,
          pending: false,
          overridden: false,
        };

        if (item.isManual) {
          manualCount += 1;
          const ten = toTenScale(manualScores?.[item.id] ?? manualScores?.[String(item.id)]);
          if (ten === null) {
            if (answered) {
              result.pending = true;
              result.earned = null;
              groupPending += 1;
              partPending += 1;
              pendingCount += 1;
            } else {
              result.score10 = 0;
            }
          } else {
            result.score10 = ten;
            result.earned = convertTenToPoints(ten, item.maxScore);
          }
          const earned = result.earned || 0;
          partManual += earned;
          groupScore += earned;
        } else {
          autoCount += 1;
          result.isCorrect = isCorrectAnswer(item.question, given);
          if (result.isCorrect) correctCount += 1;
          const override = toTenScale(overrides?.[item.id] ?? overrides?.[String(item.id)]);
          if (override !== null) {
            result.overridden = true;
            result.score10 = override;
            result.earned = convertTenToPoints(override, item.maxScore);
          } else if (result.isCorrect) {
            result.earned = item.maxScore;
          }
          partAuto += result.earned;
          groupScore += result.earned;
        }

        byQuestion[String(item.id)] = result;
        return result;
      });

      return {
        key: group.key,
        index: group.index,
        title: group.title,
        maxScore: group.maxScore,
        score: groupScore,
        pendingCount: groupPending,
        questionIds: items.map((item) => item.id),
      };
    });

    const partScore = partAuto + partManual;
    autoSum += partAuto;
    manualSum += partManual;
    totalSum += partScore;

    return {
      key: part.key,
      index: part.index,
      title: part.title,
      maxScore: part.maxScore,
      score: round2(partScore),
      autoScore: round2(partAuto),
      manualScore: round2(partManual),
      pendingCount: partPending,
      groups,
    };
  });

  const partCount = parts.length;
  return {
    parts,
    questions: byQuestion,
    // Điểm tổng thang 10 = trung bình cộng điểm các phần
    total: partCount ? round2(totalSum / partCount) : 0,
    autoScore: partCount ? round2(autoSum / partCount) : 0,
    manualScore: partCount ? round2(manualSum / partCount) : 0,
    maxScore: PART_MAX_POINTS,
    correctCount,
    autoCount,
    manualCount,
    pendingCount,
  };
}

module.exports = {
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
  buildScoreStructure,
  scoreExam,
};
