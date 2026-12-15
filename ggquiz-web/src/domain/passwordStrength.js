// Độ mạnh mật khẩu để hiện thanh đo khi đổi mật khẩu (không thay kiểm tra của máy chủ: tối thiểu 6 ký tự).
// Thuần, không import gì (kiểm thử: test/passwordStrength.test.js); tên mức nằm ở components/profile/SecuritySettings.jsx.

export const PASSWORD_MIN = 6;

export const STRENGTH_LEVELS = ["weak", "fair", "good", "strong"];

/** 0 (yếu) đến 3 (mạnh): độ dài và độ đa dạng ký tự; lặp một ký tự hay chuỗi số đơn giản bị hạ bậc. */
export function passwordStrength(password = "") {
  if (!password) return null;
  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;
  if (/^(.)\1+$/.test(password) || /^(?:0123|1234|2345|3456|4567|5678|6789|abcd|qwer)/i.test(password)) points -= 2;
  if (password.length < PASSWORD_MIN) points = 0;
  const level = Math.max(0, Math.min(3, points - 1));
  return { level, id: STRENGTH_LEVELS[level] };
}
