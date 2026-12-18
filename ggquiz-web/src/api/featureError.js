import { getApiErrorMessage } from "./client";
import { t } from "../i18n";

/** Thông báo lỗi cho các trang Chấm thi / Kết quả thi (đường dẫn mới của máy chủ). */
export function featureErrorMessage(error) {
  // 404 không kèm thông báo nghĩa là máy chủ còn chạy mã cũ, chưa có đường dẫn này
  if (error.response?.status === 404 && !error.response.data?.message) {
    return t("Máy chủ chưa có tính năng này. Hãy khởi động lại backend rồi tải lại trang.");
  }
  if (error.code === "ECONNABORTED") return t("Máy chủ phản hồi quá lâu. Hãy thử lại.");
  return getApiErrorMessage(error);
}
