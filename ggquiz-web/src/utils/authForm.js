// Kiểm tra dữ liệu nhập ở các màn hình tài khoản (máy chủ kiểm tra lại y như vậy).
import { getApiErrorMessage } from "../api/client";
import { t } from "../i18n";

export function emailError(value) {
  const email = String(value || "").trim();
  if (!email) return t("Vui lòng nhập email.");
  const [local = ""] = email.split("@");
  const valid =
    email.length <= 254 &&
    local.length <= 64 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email) &&
    !email.includes("..") &&
    !local.startsWith(".") &&
    !local.endsWith(".");
  return valid ? "" : t("Email không hợp lệ. Ví dụ đúng: ten@gmail.com");
}

export function passwordError(value) {
  const password = String(value || "");
  if (password.length < 6) return t("Mật khẩu phải có ít nhất 6 ký tự.");
  return new TextEncoder().encode(password).length > 72 ? t("Mật khẩu quá dài (tối đa 72 ký tự).") : "";
}

// Đủ lâu cho máy chủ đang ngủ thức dậy, nhưng nút bấm không chờ mãi
export const AUTH_REQUEST = { skipAuthHandler: true, timeout: 60000 };

export const isTimeout = (error) => !error.response && ["ECONNABORTED", "ETIMEDOUT"].includes(error.code);

export function authError(error) {
  if (error.response) return getApiErrorMessage(error);
  return isTimeout(error)
    ? t("Máy chủ phản hồi quá lâu. Vui lòng thử lại sau ít phút.")
    : t("Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.");
}

/** Lỗi của yêu cầu có gửi thư: quá thời hạn thì chưa biết thư đã đi hay chưa. */
export const mailRequestError = (error) =>
  isTimeout(error)
    ? t("Máy chủ phản hồi quá lâu nên chưa rõ thư đã được gửi hay chưa. Hãy kiểm tra hộp thư (cả mục Thư rác/Spam) trước khi thử lại.")
    : authError(error);

/** Chỉ cho chuyển hướng tới đường dẫn trong ứng dụng ("//trang-khác.com" cũng bắt đầu bằng "/"). */
export const safeNextPath = (next) => (next && /^\/(?![/\\])/.test(next) ? next : "/");

export const inputClass =
  "w-full border border-gg-accent/25 bg-gg-input px-4 py-3 text-gg-text outline-none transition placeholder:text-gg-muted focus:border-gg-accent";
