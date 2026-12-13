/** Phong cách và chế độ sáng / tối của trang quản trị, lưu trên trình duyệt này. */
import { DEFAULT_MODE, DEFAULT_STYLE, PALETTES, paletteOf } from "./palettes";

const STYLE_KEY = "admin_ui_style";
const MODE_KEY = "admin_theme";

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const listeners = new Set();
let current = {
  style: PALETTES[read(STYLE_KEY)] ? read(STYLE_KEY) : DEFAULT_STYLE,
  mode: read(MODE_KEY) === "light" ? "light" : DEFAULT_MODE,
};

export const getTheme = () => current;

export function subscribeTheme(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Gắn data-style / data-theme, CSS variables và favicon lên trang. */
export function applyTheme({ style, mode } = current) {
  const root = document.documentElement;
  const palette = paletteOf(style, mode);
  root.dataset.style = style;
  root.dataset.theme = mode;
  Object.entries(palette).forEach(([key, value]) => {
    const name = `--gg-${key.replace(/[A-Z0-9]+/g, (part) => `-${part.toLowerCase()}`)}`;
    root.style.setProperty(name, key === "radius" ? `${value}px` : value);
  });
  root.style.colorScheme = mode;
  document.querySelector('link[rel="icon"]')?.setAttribute("href", PALETTES[style].favicon);
}

/** Trả về false khi trình duyệt chặn lưu: giao diện vẫn đổi nhưng mất khi tải lại. */
export function setTheme(patch) {
  current = { ...current, ...patch };
  applyTheme(current);
  listeners.forEach((listener) => listener());
  try {
    localStorage.setItem(STYLE_KEY, current.style);
    localStorage.setItem(MODE_KEY, current.mode);
    return true;
  } catch {
    return false;
  }
}
