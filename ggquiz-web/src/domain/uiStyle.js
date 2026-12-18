/**
 * Phong cách giao diện (thẩm mỹ thuần túy: không đổi tên chức năng hay nội dung).
 * Danh sách nằm ở shared/uiStyles.js, dùng chung với ggquiz-admin; cách thêm phong cách ghi ở đó.
 */
import {
  DEFAULT_THEME_STYLE,
  THEME_STYLES,
  isThemeStyle,
  nextThemeStyle,
  normalizeThemeStyle,
  themeStyleOf,
  themeStylePosition,
} from "../../../shared/uiStyles.js";

export { THEME_STYLES };
export const UI_STYLE_REGISTRY = Object.fromEntries(THEME_STYLES.map((style) => [style.id, style]));
export const UI_STYLES = THEME_STYLES.map((style) => style.id);
export const DEFAULT_UI_STYLE = DEFAULT_THEME_STYLE;

export const isUiStyle = isThemeStyle;
export const normalizeUiStyle = normalizeThemeStyle;
export const uiStyleInfo = themeStyleOf;
export const uiStyleLabel = (style) => themeStyleOf(style).name;
export const uiStylePosition = themeStylePosition;

/** Phong cách kế tiếp theo chu kỳ 1 → 2 → … → N → 1, cho nút "Phong cách" trên thanh đầu trang. */
export const nextUiStyle = nextThemeStyle;
