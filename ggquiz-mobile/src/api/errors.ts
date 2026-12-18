// Biến lỗi axios thành câu thân thiện đã dịch (phần phân loại thuần nằm ở domain/apiErrorKind.ts).
import { t } from "../i18n";
import { wakeMinutes } from "../domain/chatHistory";
import { apiErrorKind, retryAfterMs, serverMessage, type ErrorLike } from "../domain/apiErrorKind";

export { apiErrorKind };
export type { ApiErrorKind } from "../domain/apiErrorKind";

/** "Thử lại sau 2 phút" từ retryAfterMs / Retry-After của lỗi 429 (backend ghi cả hai). */
export function waitText(ms: number): string {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  if (seconds < 60) return t("{count} giây", { count: seconds });
  return t("{count} phút", { count: Math.ceil(seconds / 60) });
}

export function errorMessage(error: unknown): string {
  const kind = apiErrorKind(error);
  const serverText = serverMessage(error);

  if (kind === "offline") return t("Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.");
  if (kind === "timeout") return t("Máy chủ phản hồi quá chậm. Hãy thử lại.");
  if (kind === "rateLimited") {
    const retry = retryAfterMs(error);
    const base = serverText || t("Bạn thao tác quá nhanh. Hãy đợi một chút rồi thử lại.");
    return retry ? `${base} (${t("Thử lại sau {wait}", { wait: waitText(retry) })})` : base;
  }
  if (kind === "tooLarge") return t("Dữ liệu gửi lên quá lớn.");
  if (kind === "server" && !serverText) return t("Máy chủ đang gặp sự cố. Hãy thử lại sau.");
  return serverText || (error as ErrorLike)?.message || t("Đã xảy ra lỗi. Vui lòng thử lại.");
}

/** Lỗi khi hỏi Siêu thú: ngủ (hết năng lượng) hoặc hết lượt trong ngày được nói riêng, còn lại như errorMessage. */
export function companionErrorMessage(error: unknown): string {
  const data = (error as { response?: { data?: { code?: string; wakeInMs?: number } } }).response?.data;
  if (data?.code === "COMPANION_SLEEP") return t("Siêu thú đang ngủ, hãy quay lại sau {count} phút.", { count: wakeMinutes(data.wakeInMs ?? 0) });
  if (data?.code === "COMPANION_QUOTA") return t("Hôm nay Siêu thú đã trả lời đủ số câu. Hãy quay lại vào ngày mai.");
  return errorMessage(error);
}
