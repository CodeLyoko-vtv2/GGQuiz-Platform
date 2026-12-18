// Đơn phúc khảo gộp của một lượt thi thật: thí sinh gom lý do theo từng câu (và một lý do chung nếu muốn)
// rồi gửi đúng một lần. Hàm thuần túy; web lặp lại giới hạn ở ggquiz-web/src/domain/appealDraft.js.

const REVIEW_LIMITS = Object.freeze({ reasonMax: 1000, maxItems: 200 });

class ReviewBatchError extends Error {}

function cleanReason(value, label) {
  const text = String(value ?? "").trim();
  if (text.length > REVIEW_LIMITS.reasonMax) {
    throw new ReviewBatchError(`${label} tối đa ${REVIEW_LIMITS.reasonMax} ký tự.`);
  }
  return text;
}

/**
 * Đọc đơn phúc khảo từ body: `{ items: [{ questionId, reason }], overall }`.
 * Body kiểu cũ `{ questionId, reason }` (một yêu cầu) được đọc thành một đơn một mục.
 * `questionIds` là mã các câu của đề, theo thứ tự. Ném ReviewBatchError khi đơn không hợp lệ.
 * @returns {{ items: { questionId: number, number: number, reason: string }[], overall: string }}
 */
function readReviewBatch(body = {}, questionIds = []) {
  const source = body && typeof body === "object" ? body : {};
  const legacy = !Array.isArray(source.items) && ("reason" in source || "questionId" in source);
  const rawItems = legacy
    ? source.questionId === null || source.questionId === undefined || source.questionId === ""
      ? []
      : [{ questionId: source.questionId, reason: source.reason }]
    : Array.isArray(source.items)
      ? source.items
      : [];
  const overallRaw = legacy && !rawItems.length ? source.reason : source.overall;

  if (rawItems.length > REVIEW_LIMITS.maxItems) {
    throw new ReviewBatchError("Đơn phúc khảo có quá nhiều câu.");
  }

  const order = new Map(questionIds.map((id, index) => [Number(id), index + 1]));
  const seen = new Map();
  for (const raw of rawItems) {
    const questionId = Number(raw?.questionId);
    const number = order.get(questionId);
    if (!number) throw new ReviewBatchError("Có câu hỏi không thuộc bí kíp này.");
    const reason = cleanReason(raw?.reason, `Lý do phúc khảo câu ${number}`);
    if (!reason) throw new ReviewBatchError(`Vui lòng nhập lý do phúc khảo câu ${number}.`);
    // Cùng một câu gửi hai lần: giữ lý do sau cùng
    seen.set(questionId, { questionId, number, reason });
  }

  const items = [...seen.values()].sort((a, b) => a.number - b.number);
  const overall = cleanReason(overallRaw, "Lý do chung");
  if (!items.length && !overall) {
    throw new ReviewBatchError("Hãy thêm ít nhất một câu cần phúc khảo hoặc nhập lý do chung.");
  }
  return { items, overall };
}

/** Các dòng ExamReviewRequest của một đơn: mỗi câu một dòng, lý do chung là dòng `questionId = null`. */
function reviewRows(batch, participantId) {
  const rows = batch.items.map((item) => ({ participantId, questionId: item.questionId, reason: item.reason }));
  if (batch.overall) rows.push({ participantId, questionId: null, reason: batch.overall });
  return rows;
}

/**
 * Trạng thái phúc khảo của một lượt thi theo các yêu cầu đã lưu.
 * Đã có bất kỳ yêu cầu nào (kể cả từ cách gửi lẻ từng câu trước đây) là đã dùng quyền phúc khảo.
 */
function appealStateOf(requests = []) {
  const list = Array.isArray(requests) ? requests : [];
  const times = list.map((row) => new Date(row.createdAt).getTime()).filter(Number.isFinite);
  return {
    submitted: list.length > 0,
    submittedAt: times.length ? new Date(Math.min(...times)).toISOString() : null,
    pending: list.filter((row) => row.status === "pending").length,
    questionCount: list.filter((row) => row.questionId !== null && row.questionId !== undefined).length,
    hasOverall: list.some((row) => row.questionId === null || row.questionId === undefined),
  };
}

module.exports = { REVIEW_LIMITS, ReviewBatchError, readReviewBatch, reviewRows, appealStateOf };
