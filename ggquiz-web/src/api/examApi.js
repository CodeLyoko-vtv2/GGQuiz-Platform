import api, { getApiErrorMessage } from "./client";
import { t } from "../i18n";

// Máy chủ cho Thần thú hộ mệnh tối đa khoảng hai phút để chấm phần tự luận
const GRADING_TIMEOUT_MS = 150000;

/** Nộp bài thi thử: máy chủ chấm lại, Thần thú hộ mệnh chấm phần tự luận. */
export async function submitPractice(examId, answers, { regrade = false } = {}) {
  const { data } = await api.post(
    `/exams/${examId}/practice`,
    { answers, regrade },
    { timeout: GRADING_TIMEOUT_MS }
  );
  return data;
}

export function practiceErrorMessage(error) {
  // 404 không kèm thông báo nghĩa là máy chủ còn chạy mã cũ
  if (error.response?.status === 404 && !error.response.data?.message) {
    return t("Máy chủ chưa có tính năng chấm thi thử. Hãy khởi động lại backend rồi bấm chấm lại.");
  }
  if (error.code === "ECONNABORTED") return t("Thần thú hộ mệnh chấm quá lâu. Hãy thử chấm lại.");
  return getApiErrorMessage(error);
}
