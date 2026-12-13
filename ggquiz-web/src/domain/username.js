import { t } from "../i18n";

// Danh tính người dùng: tên hiển thị và @username. Quy tắc định dạng khớp với
// ggquiz-backend/domain/usernameValidator.js (từ cấm và trùng lặp do máy chủ kiểm tra).

export const USERNAME_MAX = 30;
export const DISPLAY_NAME_MAX = 80;

const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9._]{1,28}[a-z0-9])?$/;

/** Giá trị trong ô nhập: viết thường, bỏ khoảng trắng và dấu @ người dùng gõ thừa. */
export const normalizeUsername = (raw) =>
  String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "");

export function usernameFormatError(username) {
  if (!username) return t("Vui lòng nhập tên người dùng.");
  if (username.length < 3 || username.length > USERNAME_MAX) {
    return t("Tên người dùng phải từ 3 đến {USERNAME_MAX} ký tự.", { USERNAME_MAX });
  }
  if (!USERNAME_PATTERN.test(username)) {
    return t("Chỉ dùng chữ không dấu a-z, số, dấu _ và dấu chấm; bắt đầu và kết thúc bằng chữ hoặc số.");
  }
  if (username.includes("..")) return t("Không được có hai dấu chấm liền nhau.");
  return "";
}

/** Gợi ý từ tên hiển thị hoặc email: "Nguyễn Vũ Huy" -> "nguyenvuhuy". */
export function slugifyUsername(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9._]+/g, "")
    .replace(/\.{2,}/g, ".")
    .replace(/^[._]+/, "")
    .slice(0, USERNAME_MAX)
    .replace(/[._]+$/, "");
}

/** `name` còn trong phiên đăng nhập lưu từ trước khi đổi tên trường. */
export const displayNameOf = (user, fallback = t("Người dùng")) =>
  String(user?.displayName || user?.name || "").trim() || fallback;

export const profilePath = (user) =>
  user?.username ? `/u/${user.username}` : user?.id ? `/user/${user.id}` : "";
