// Phân loại lỗi mạng / HTTP thành vài nhóm để giao diện chọn câu thông báo và cách phản ứng. Thuần: test được bằng node:test.
export type ApiErrorKind = "offline" | "timeout" | "rateLimited" | "unauthorized" | "forbidden" | "notFound" | "tooLarge" | "server" | "other";

export type ErrorLike = {
  code?: string;
  message?: string;
  response?: {
    status?: number;
    data?: { message?: string; error?: string; errors?: string[]; code?: string; retryAfterMs?: number };
    headers?: Record<string, string>;
  };
};

export function apiErrorKind(error: unknown): ApiErrorKind {
  const e = (error ?? {}) as ErrorLike;
  const status = e.response?.status;
  if (!e.response) return e.code === "ECONNABORTED" || e.code === "ETIMEDOUT" ? "timeout" : "offline";
  if (status === 429) return "rateLimited";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "notFound";
  if (status === 413) return "tooLarge";
  if (status && status >= 500) return "server";
  return "other";
}

/** Thời gian chờ (ms) của lỗi 429: backend ghi cả `retryAfterMs` trong JSON lẫn header Retry-After (giây). */
export function retryAfterMs(error: unknown): number {
  const e = (error ?? {}) as ErrorLike;
  const fromBody = Number(e.response?.data?.retryAfterMs);
  if (Number.isFinite(fromBody) && fromBody > 0) return fromBody;
  const fromHeader = Number(e.response?.headers?.["retry-after"]);
  return Number.isFinite(fromHeader) && fromHeader > 0 ? fromHeader * 1000 : 0;
}

/** Thông báo của máy chủ (message / error / errors[]), hoặc rỗng. */
export function serverMessage(error: unknown): string {
  const data = ((error ?? {}) as ErrorLike).response?.data;
  if (!data) return "";
  if (data.message) return data.message;
  if (data.error) return data.error;
  return Array.isArray(data.errors) ? data.errors.join(", ") : "";
}
