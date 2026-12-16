// Đơn phúc khảo nháp của một lượt thi thật: gom lý do theo từng câu (và lý do chung) trước khi gửi một lần duy nhất.
// Hàm thuần túy; giới hạn trùng backend domain/reviewBatch.js (REVIEW_LIMITS).

export const APPEAL_REASON_MAX = 1000;

export const emptyDraft = () => ({ items: {}, overall: "" });

const clip = (value) => String(value ?? "").slice(0, APPEAL_REASON_MAX);

/** Đọc đơn nháp đã lưu (localStorage), bỏ phần hỏng. */
export function readDraft(raw) {
  if (!raw || typeof raw !== "object") return emptyDraft();
  const items = {};
  Object.entries(raw.items && typeof raw.items === "object" ? raw.items : {}).forEach(([key, reason]) => {
    const id = Number(key);
    const text = clip(reason);
    if (Number.isInteger(id) && id > 0 && text.trim()) items[id] = text;
  });
  return { items, overall: clip(raw.overall) };
}

/** Thêm hoặc sửa lý do của một câu; lý do trống thì gỡ câu khỏi đơn. */
export function setDraftItem(draft, questionId, reason) {
  const text = clip(reason);
  if (!text.trim()) return removeDraftItem(draft, questionId);
  return { ...draft, items: { ...draft.items, [Number(questionId)]: text } };
}

export function removeDraftItem(draft, questionId) {
  const items = { ...draft.items };
  delete items[Number(questionId)];
  return { ...draft, items };
}

export const setDraftOverall = (draft, overall) => ({ ...draft, overall: clip(overall) });

/** Số câu trong đơn (chỉ tính câu còn thuộc đề khi biết danh sách câu). */
export function draftCount(draft, questionIds = null) {
  const ids = Object.keys(draft.items).map(Number);
  return questionIds ? ids.filter((id) => questionIds.includes(id)).length : ids.length;
}

/** Đơn có gì để gửi: ít nhất một câu, hoặc lý do chung. */
export function canSubmitDraft(draft, questionIds = null) {
  return draftCount(draft, questionIds) > 0 || Boolean(draft.overall.trim());
}

/** Body gửi máy chủ `{ items: [{ questionId, reason }], overall }`, câu theo thứ tự đề. */
export function draftPayload(draft, questionIds) {
  const items = questionIds
    .filter((id) => draft.items[id] !== undefined && draft.items[id].trim())
    .map((id) => ({ questionId: id, reason: draft.items[id].trim() }));
  return { items, overall: draft.overall.trim() };
}

/** Số thứ tự (1, 2, ...) các câu trong đơn, theo thứ tự đề. */
export function draftNumbers(draft, questionIds) {
  return questionIds.flatMap((id, index) => (draft.items[id] !== undefined ? [index + 1] : []));
}
