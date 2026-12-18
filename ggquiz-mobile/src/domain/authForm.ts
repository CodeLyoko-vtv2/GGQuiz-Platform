// Kiểm tra ô nhập ở máy trước khi gọi API. Máy chủ vẫn là nơi quyết định cuối cùng (từ cấm, trùng tên...).
// Thuần, trả MÃ lỗi (không import i18n) để test bằng node:test; màn hình đổi mã thành câu đã dịch.
// Quy tắc khớp ggquiz-backend: authController.emailError, passwordResetService.passwordError,
// usernameValidator (định dạng), userProfile.readDateOfBirth.

export type FieldError =
  | "emailRequired" | "emailInvalid"
  | "passwordRequired" | "passwordShort" | "passwordLong"
  | "usernameRequired" | "usernameLength" | "usernameChars" | "usernameDots"
  | "nameShort" | "nameLong"
  | "dobRequired" | "dobInvalid" | "dobFuture"
  | "codeInvalid"
  | "";

export const USERNAME_MAX = 30;
export const DISPLAY_NAME_MAX = 80;
export const PASSWORD_MIN = 6;
const MIN_BIRTH_YEAR = 1900;

export function emailError(raw: string): FieldError {
  const email = raw.trim();
  if (!email) return "emailRequired";
  const [local = ""] = email.split("@");
  const valid =
    email.length <= 254 &&
    local.length <= 64 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email) &&
    !email.includes("..") &&
    !local.startsWith(".") &&
    !local.endsWith(".");
  return valid ? "" : "emailInvalid";
}

export function passwordError(password: string): FieldError {
  if (!password) return "passwordRequired";
  if (password.length < PASSWORD_MIN) return "passwordShort";
  // bcrypt chỉ dùng 72 byte đầu
  if (utf8Length(password) > 72) return "passwordLong";
  return "";
}

function utf8Length(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) as number;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** Ô nhập: viết thường, bỏ khoảng trắng và dấu @ gõ thừa (như web `normalizeUsername`). */
export const normalizeUsername = (raw: string) => String(raw ?? "").trim().toLowerCase().replace(/^@+/, "");

const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9._]{1,28}[a-z0-9])?$/;

export function usernameError(username: string): FieldError {
  if (!username) return "usernameRequired";
  if (username.length < 3 || username.length > USERNAME_MAX) return "usernameLength";
  if (!USERNAME_PATTERN.test(username)) return "usernameChars";
  if (username.includes("..")) return "usernameDots";
  return "";
}

export function displayNameError(raw: string): FieldError {
  const name = raw.trim();
  if (name.length < 2) return "nameShort";
  if (name.length > DISPLAY_NAME_MAX) return "nameLong";
  return "";
}

/** Gõ "20052002" hoặc "2005-2" thành "2005-20-02": thêm dấu gạch ngang theo năm-tháng-ngày. */
export function formatDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)].filter(Boolean);
  return parts.join("-");
}

/** Ngày sinh YYYY-MM-DD hợp lệ (có thật trên lịch, không ở tương lai, từ năm 1900). */
export function dateOfBirthError(value: string, now = new Date()): FieldError {
  if (!value) return "dobRequired";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "dobInvalid";
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!real || year < MIN_BIRTH_YEAR) return "dobInvalid";
  // Ngày lịch của người ở múi giờ sớm nhất có thể đi trước UTC gần một ngày
  if (date.getTime() > now.getTime() + 86400000) return "dobFuture";
  return "";
}

export function codeError(code: string): FieldError {
  return /^\d{6}$/.test(code.trim()) ? "" : "codeInvalid";
}

/** Dưới 18 tuổi: nạp tiền bị giới hạn (hiển thị nhắc, server mới là nơi áp dụng). */
export function isUnder18(dateOfBirth: string, now = new Date()): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth);
  if (!match) return true;
  const adult = new Date(Date.UTC(Number(match[1]) + 18, Number(match[2]) - 1, Number(match[3])));
  return adult.getTime() > now.getTime();
}
