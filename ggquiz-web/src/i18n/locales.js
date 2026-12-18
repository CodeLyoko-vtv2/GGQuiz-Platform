/**
 * Các ngôn ngữ hệ thống. Danh sách mã phải khớp `SUPPORTED_LANGUAGES` ở backend
 * (domain/userProfile.js). Tiếng Việt là ngôn ngữ gốc nên không có từ điển.
 */
export const DEFAULT_LOCALE = "vi";

export const LOCALES = [
  { code: "vi", intl: "vi-VN", load: null },
  { code: "en", intl: "en-US", load: () => import("./messages/en.js") },
  { code: "zh", intl: "zh-CN", load: () => import("./messages/zh.js") },
  { code: "ko", intl: "ko-KR", load: () => import("./messages/ko.js") },
  { code: "ja", intl: "ja-JP", load: () => import("./messages/ja.js") },
];

export const findLocale = (code) => LOCALES.find((item) => item.code === code) || LOCALES[0];

/**
 * Danh sách cho ô chọn ngôn ngữ: tên viết bằng ngôn ngữ giao diện `displayCode` (lấy từ CLDR của
 * trình duyệt) và xếp theo bảng chữ cái của ngôn ngữ đó. Thêm ngôn ngữ mới chỉ cần thêm vào LOCALES.
 */
export function listLocales(displayCode) {
  const { intl } = findLocale(displayCode);
  const names = new Intl.DisplayNames([intl], { type: "language" });
  return LOCALES.map(({ code }) => {
    const name = names.of(code);
    return { code, name: name.charAt(0).toLocaleUpperCase(intl) + name.slice(1) };
  }).sort((a, b) => a.name.localeCompare(b.name, intl));
}
