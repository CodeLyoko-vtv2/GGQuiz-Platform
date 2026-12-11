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

/** questionId = null: phúc khảo toàn bài. */
export async function requestExamReview(examId, sessionId, { questionId = null, reason }) {
  const { data } = await api.post(`/exams/${examId}/results/${sessionId}/review-requests`, {
    questionId,
    reason,
  });
  return data;
}
