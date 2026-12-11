import api from "./client";

/** Mở (hoặc dùng lại) phòng thi thật cho một đề. */
export async function createLiveSession(examId) {
  const { data } = await api.post(`/exams/${examId}/live-sessions`);
  return data.session;
}
