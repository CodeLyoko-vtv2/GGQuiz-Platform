// Bốn bảng màu = 2 phong cách × sáng/tối. Giá trị chép từ ggquiz-web/src/styles/theme.css
// (khối [data-style][data-theme]); danh sách phong cách lấy từ shared/uiStyles.js nên thêm
// phong cách mới ở đó thì mobile tự có nút xoay vòng, chỉ cần thêm bảng màu ở đây.
import { THEME_STYLES, normalizeThemeStyle } from "../../../shared/uiStyles.js";

export type ThemeMode = "light" | "dark";
export type StyleId = "valorant" | "fantasy";

export type Palette = {
  bg: string;
  surface: string;
  panel: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accent2: string;
  onAccent: string;
  accentText: string;
  dangerText: string;
  okText: string;
  warnText: string;
  /** Bo góc: Valorant vuông, Fantasy 5px (như web). */
  radius: number;
};

export const PALETTES: Record<StyleId, Record<ThemeMode, Palette>> = {
  valorant: {
    light: {
      bg: "#ece8e1", surface: "#f8f7f4", panel: "#f8f7f4", text: "#0f1923", muted: "#4f5a66", border: "#cfc8bc",
      accent: "#ff4655", accent2: "#00b894", onAccent: "#0f1923", accentText: "#c02033",
      dangerText: "#b4182a", okText: "#0b6b47", warnText: "#8a5300", radius: 2,
    },
    dark: {
      bg: "#0f1923", surface: "#16212e", panel: "#16212e", text: "#ece8e1", muted: "#9aa7b5", border: "#263547",
      accent: "#ff4655", accent2: "#18e0b8", onAccent: "#0f1923", accentText: "#ff6673",
      dangerText: "#ff7a85", okText: "#5fe3b0", warnText: "#ffc266", radius: 2,
    },
  },
  fantasy: {
    light: {
      bg: "#f7f3e8", surface: "#fdfbf5", panel: "#fdfbf5", text: "#2c2218", muted: "#6a5b46", border: "#d6c7a9",
      accent: "#5b46e8", accent2: "#c89b3c", onAccent: "#ffffff", accentText: "#5b46e8",
      dangerText: "#b4182a", okText: "#2f6b2a", warnText: "#8a5300", radius: 8,
    },
    dark: {
      bg: "#0e101a", surface: "#161929", panel: "#161929", text: "#f3efe6", muted: "#a5a8c0", border: "#2e3354",
      accent: "#7c69ef", accent2: "#e0b04b", onAccent: "#0e101a", accentText: "#a799ff",
      dangerText: "#ff7a85", okText: "#7fdca0", warnText: "#f0c46a", radius: 8,
    },
  },
};

export const STYLES = THEME_STYLES as { id: StyleId; name: string }[];

export const paletteOf = (style: string, mode: ThemeMode): Palette =>
  PALETTES[normalizeThemeStyle(style) as StyleId][mode];
