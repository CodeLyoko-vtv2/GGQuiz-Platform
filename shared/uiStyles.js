/**
 * Danh sách phong cách giao diện dùng chung cho ggquiz-web (kể cả Landing) và ggquiz-admin.
 * Thứ tự ở đây là thứ tự nút "Phong cách" xoay vòng: 1 → 2 → … → N → 1.
 *
 * Thêm một phong cách: thêm một mục ở đây, rồi
 *  - web: hai khối token trong src/styles/theme.css (sáng, tối), một biểu trưng trong components/brand,
 *    tên phong cách vào script đầu index.html và một tệp favicon trong public/;
 *  - admin: một bảng màu trong src/theme/palettes.js và tệp favicon trong public/.
 * Tệp này là ES module thuần, không import gì, để cả trình duyệt lẫn Node (node:test) đọc được.
 */
export const THEME_STYLES = [
  // Tên riêng giữ nguyên ở mọi ngôn ngữ
  { id: "valorant", name: "Valorant", favicon: "/favicon.svg", fonts: "Barlow · Be Vietnam Pro" },
  { id: "fantasy", name: "Fantasy", favicon: "/favicon-fantasy.svg", fonts: "Philosopher · Be Vietnam Pro" },
];

export const DEFAULT_THEME_STYLE = THEME_STYLES[0].id;

export const themeStyleIds = () => THEME_STYLES.map((style) => style.id);

export const isThemeStyle = (value) => THEME_STYLES.some((style) => style.id === value);

/** Giá trị lạ hoặc rỗng quay về phong cách mặc định. */
export const normalizeThemeStyle = (value) => (isThemeStyle(value) ? value : DEFAULT_THEME_STYLE);

export const themeStyleOf = (value) => THEME_STYLES.find((style) => style.id === normalizeThemeStyle(value));

/** Vị trí (bắt đầu từ 1) của phong cách trong vòng xoay, để báo "2/5". */
export const themeStylePosition = (value) => THEME_STYLES.findIndex((style) => style.id === normalizeThemeStyle(value)) + 1;

/** Phong cách kế tiếp theo chu kỳ 1 → 2 → … → N → 1. */
export function nextThemeStyle(value) {
  const index = THEME_STYLES.findIndex((style) => style.id === normalizeThemeStyle(value));
  return THEME_STYLES[(index + 1) % THEME_STYLES.length].id;
}
