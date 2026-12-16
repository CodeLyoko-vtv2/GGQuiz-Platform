import api from "./client";

/** Trả về { exam, results }: các lượt thi thật của mình trong đề này. */
export async function listExamResults(examId) {
  const { data } = await api.get(`/exams/${examId}/results`);
  return data;
}

export async function getExamResult(examId, sessionId) {
  const { data } = await api.get(`/exams/${examId}/results/${sessionId}`);
  return data;
}

/**
 * Gửi đơn phúc khảo của một lượt thi (một lần duy nhất):
 * `{ items: [{ questionId, reason }], overall }` — lý do từng câu và lý do chung toàn bài (có thể trống).
 */
export async function submitExamReview(examId, sessionId, { items, overall }) {
  const { data } = await api.post(`/exams/${examId}/results/${sessionId}/review-requests`, { items, overall });
  return data;
}
