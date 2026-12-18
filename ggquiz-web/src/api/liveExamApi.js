import api from "./client";

/** Mở (hoặc dùng lại) phòng thi thật cho một đề. */
export async function createLiveSession(examId) {
  const { data } = await api.post(`/exams/${examId}/live-sessions`);
  return data.session;
}

/** Phòng thi đang giữ chân tài khoản `{ role, sessionId, examId, examTitle, code, status, path }`, hoặc null. */
export async function getActiveRoom() {
  const { data } = await api.get("/live-exams/active", { skipAuthHandler: true });
  return data.active || null;
}

/** Lỗi 409 của máy chủ khi tài khoản đang ở một phòng thi khác: trả về phòng đó, hoặc null. */
export function activeRoomOf(error) {
  const data = error?.response?.data;
  return error?.response?.status === 409 && data?.code === "ACTIVE_ROOM" ? data.active || null : null;
}
