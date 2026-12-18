/**
 * Phong cách giao diện đã chọn trên trình duyệt này, gắn lên <html data-style> cạnh data-theme.
 * Chỉ lưu ở localStorage: không phải dữ liệu tài khoản.
 */
import { DEFAULT_UI_STYLE, isUiStyle, normalizeUiStyle, uiStyleInfo } from "../domain/uiStyle";

export const UI_STYLE_KEY = "ggquiz_ui_style";
const CHANGE_EVENT = "ggquiz:ui-style-changed";

export function readUiStyle() {
  try {
    return normalizeUiStyle(localStorage.getItem(UI_STYLE_KEY));
  } catch {
    return DEFAULT_UI_STYLE;
  }
}

/** Gắn thuộc tính để CSS đổi bộ màu và đổi biểu tượng trên thẻ trình duyệt; không ghi gì xuống ổ đĩa. */
export function applyUiStyle(style) {
  document.documentElement.dataset.style = normalizeUiStyle(style);
  document.querySelector('link[rel="icon"]')?.setAttribute("href", uiStyleInfo(style).favicon);
}

/** Trình duyệt chặn lưu thì vẫn đổi giao diện trong phiên này; trả về false để nơi gọi báo cho người dùng. */
export function writeUiStyle(style) {
  if (!isUiStyle(style)) return false;
  applyUiStyle(style);
  let saved = true;
  try {
    localStorage.setItem(UI_STYLE_KEY, style);
  } catch {
    saved = false;
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: style }));
  return saved;
}

/** Gọi `onChange` khi phong cách đổi, ở tab này hoặc tab khác. */
export function subscribeUiStyle(onChange) {
  const onStorage = (event) => {
    if (event.key !== UI_STYLE_KEY && event.key !== null) return;
    applyUiStyle(readUiStyle());
    onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
