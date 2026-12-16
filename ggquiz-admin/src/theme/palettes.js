/**
 * Bảng màu của trang quản trị, cùng giá trị với ggquiz-web/src/styles/theme.css.
 * Đây là nguồn duy nhất: CSS variables (prefs.js) và theme của antd (antdTheme.js) đều lấy từ đây.
 * Danh sách, thứ tự, tên và favicon của phong cách lấy từ shared/uiStyles.js (dùng chung với ggquiz-web);
 * thêm phong cách mới: thêm mục ở đó rồi thêm một bảng màu có đủ `light` và `dark` vào COLORS.
 */
import { DEFAULT_THEME_STYLE, THEME_STYLES } from "../../../shared/uiStyles.js";

const valorantFonts = {
  fontDisplay: '"Barlow Condensed", "Be Vietnam Pro", system-ui, sans-serif',
  fontBody: '"Be Vietnam Pro", system-ui, sans-serif',
  radius: 0,
};

const fantasyFonts = {
  fontDisplay: '"Philosopher", "Be Vietnam Pro", Georgia, serif',
  fontBody: '"Be Vietnam Pro", system-ui, sans-serif',
  radius: 5,
};

const COLORS = {
  valorant: {
    light: {
      ...valorantFonts,
      bg: "#ece8e1",
      panel: "#f8f7f4",
      row: "#f1eee8",
      text: "#0f1923",
      muted: "#4f5a66",
      border: "#cfc8bc",
      accent: "#ff4655",
      accentText: "#c02033",
      accent2: "#00b894",
      accent2Text: "#007358",
      onAccent: "#0f1923",
      ok: "#0b6b47",
    },
    dark: {
      ...valorantFonts,
      bg: "#0f1923",
      panel: "#16212e",
      row: "#131d29",
      text: "#ece8e1",
      muted: "#9aa7b5",
      border: "#263547",
      accent: "#ff4655",
      accentText: "#ff6673",
      accent2: "#18e0b8",
      accent2Text: "#18e0b8",
      onAccent: "#0f1923",
      ok: "#5fe3b0",
    },
  },
  fantasy: {
    light: {
      ...fantasyFonts,
      bg: "#f7f3e8",
      panel: "#fdfbf5",
      row: "#f9f5ec",
      text: "#2c2218",
      muted: "#6a5b46",
      border: "#d6c7a9",
      accent: "#5b46e8",
      accentText: "#5b46e8",
      accent2: "#c89b3c",
      accent2Text: "#8a6414",
      onAccent: "#ffffff",
      ok: "#2f6b2a",
    },
    dark: {
      ...fantasyFonts,
      bg: "#0e101a",
      panel: "#161929",
      row: "#121524",
      text: "#f3efe6",
      muted: "#a5a8c0",
      border: "#2e3354",
      accent: "#7c69ef",
      accentText: "#a799ff",
      accent2: "#e0b04b",
      accent2Text: "#e0b04b",
      onAccent: "#0e101a",
      ok: "#7fdca0",
    },
  },
};

/** { [id]: { name, favicon, light, dark } } theo thứ tự xoay vòng; phong cách chưa có bảng màu tạm mượn màu mặc định. */
export const PALETTES = Object.fromEntries(
  THEME_STYLES.map((style) => [style.id, { name: style.name, favicon: style.favicon, ...(COLORS[style.id] || COLORS[DEFAULT_THEME_STYLE]) }])
);

export const DEFAULT_STYLE = DEFAULT_THEME_STYLE;
export const DEFAULT_MODE = "dark";

export const paletteOf = (style, mode) => (PALETTES[style] || PALETTES[DEFAULT_STYLE])[mode === "light" ? "light" : "dark"];
