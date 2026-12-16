import api from "./client";

// Máy chủ cho Siêu thú hộ mệnh tối đa khoảng hai phút để chấm phần tự luận
const SUGGEST_TIMEOUT_MS = 150000;

// Chấm thi luôn nằm trong phạm vi một đề
const sessionUrl = (examId, sessionId) => `/exams/${examId}/grading/sessions/${sessionId}`;
const sheetUrl = (examId, sessionId, participantId) =>
  `${sessionUrl(examId, sessionId)}/participants/${participantId}`;

/** Trả về { exam, sessions }: các đợt thi mình đã tổ chức cho đề này. */
export async function listGradingSessions(examId) {
  const { data } = await api.get(`/exams/${examId}/grading/sessions`);
  return data;
}

export async function getGradingSession(examId, sessionId) {
  const { data } = await api.get(sessionUrl(examId, sessionId));
  return data;
}

export async function publishGradingSession(examId, sessionId) {
  const { data } = await api.post(`${sessionUrl(examId, sessionId)}/publish`);
  return data;
}

export async function getParticipantSheet(examId, sessionId, participantId) {
  const { data } = await api.get(sheetUrl(examId, sessionId, participantId));
  return data;
}

export async function saveParticipantGrade(examId, sessionId, participantId, body) {
  const { data } = await api.put(sheetUrl(examId, sessionId, participantId), body);
  return data;
}

export async function suggestGrades(examId, sessionId, participantId) {
  const { data } = await api.post(`${sheetUrl(examId, sessionId, participantId)}/ai-suggest`, null, {
    timeout: SUGGEST_TIMEOUT_MS,
  });
  return data;
}
