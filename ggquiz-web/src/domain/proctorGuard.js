// Quy tắc thuần túy của bộ bảo vệ phòng thi thật (hooks/useExamProctorGuard.js): phím tắt bị chặn,
// phát hiện thanh bên làm hẹp vùng hiển thị, nhận diện phần tử do tiện ích ngoài chèn vào trang.
// Không import i18n để chạy được bằng `node --test`. Lý do gửi máy chủ trùng backend domain/proctor.js.

/** Lý do khóa đề (đề bị che cho tới khi hết lý do). Phải nằm trong LOCK_REASONS của backend. */
export const LOCK_REASONS = Object.freeze(["sidebar", "focus", "devtools", "translate", "framed"]);

// Thanh bên của trình duyệt / tiện ích rộng ít nhất ~320px: mất hơn 12% bề ngang so với lúc vào thi là nghi vấn
export const SIDEBAR_SHRINK = 0.12;
// Trang bị đẩy hẹp lại (tiện ích chèn thanh bên vào chính trang) từ chừng này điểm ảnh
export const SQUEEZE_PX = 120;
// Mất tiêu điểm thoáng qua (hộp thoại xin quyền micro, bấm nhầm) không tính
export const FOCUS_GRACE_MS = 1500;

const COPY_KEYS = new Set(["c", "x", "a", "u", "s", "p"]);
const DEVTOOLS_KEYS = new Set(["i", "j", "c", "k"]);

/**
 * Phím tắt bị chặn trong phòng thi, hoặc null.
 * `editable`: đang gõ trong ô trả lời — được chọn hết / sao chép / cắt chữ của chính mình (Ctrl+A, C, X);
 * lấy chữ ra ngoài thì không được vì dán vào chỉ nhận chữ chép từ ô trả lời (xem allowPaste).
 * @returns {"devtools" | "source" | "print" | "save" | "copy" | null}
 */
export function blockedShortcut({ key = "", ctrlKey = false, metaKey = false, shiftKey = false, altKey = false } = {}, { editable = false } = {}) {
  const lower = String(key).toLowerCase();
  if (lower === "f12") return "devtools";
  const mod = ctrlKey || metaKey;
  if (!mod) return null;
  if (shiftKey && DEVTOOLS_KEYS.has(lower)) return "devtools";
  // Cmd+Option+I / J / C trên macOS
  if (metaKey && altKey && DEVTOOLS_KEYS.has(lower)) return "devtools";
  if (!COPY_KEYS.has(lower)) return null;
  if (lower === "u") return "source";
  if (lower === "p") return "print";
  if (lower === "s") return "save";
  return editable ? null : "copy";
}

/**
 * Chỉ dán được chữ chép từ chính ô trả lời trong phòng thi (sắp xếp lại bài tự luận),
 * không dán được chữ mang từ ngoài vào (đáp án của AI, tài liệu).
 */
export function allowPaste(pasted, copiedInside = []) {
  const text = String(pasted ?? "");
  if (!text.trim()) return true;
  return copiedInside.some((item) => item === text);
}

/**
 * Tỉ lệ bề ngang vùng hiển thị so với cửa sổ, tính theo điểm ảnh vật lý nên không đổi khi phóng to / thu nhỏ trang
 * (innerWidth * devicePixelRatio) và tỉ lệ màn hình của hệ điều hành chỉ là hằng số nhân.
 */
export function viewportRatio({ innerWidth = 0, outerWidth = 0, devicePixelRatio = 1 } = {}) {
  if (!outerWidth || !innerWidth) return null;
  return (innerWidth * (devicePixelRatio || 1)) / outerWidth;
}

/**
 * Bề ngang hiện tại bị hụt so với lúc sạch nhất (`baseline` = tỉ lệ lớn nhất đã thấy) đủ để là một thanh bên
 * hoặc công cụ nhà phát triển ghim ở cạnh.
 */
export function sidebarSuspected(ratio, baseline, shrink = SIDEBAR_SHRINK) {
  if (!ratio || !baseline) return false;
  return ratio < baseline * (1 - shrink);
}

/** Trang bị tiện ích đẩy hẹp lại: `body` hẹp hơn hẳn vùng hiển thị. */
export function pageSqueezed({ bodyWidth = 0, viewportWidth = 0 } = {}, px = SQUEEZE_PX) {
  if (!bodyWidth || !viewportWidth) return false;
  return viewportWidth - bodyWidth > px;
}

const SAFE_TAGS = new Set(["SCRIPT", "STYLE", "LINK", "META", "NOSCRIPT", "TEMPLATE", "TITLE", "BASE", "HEAD", "BODY"]);

/**
 * Phần tử con trực tiếp của <html> / <body> có phải do tiện ích ngoài chèn vào (Sider, Monica, Copilot,
 * Google Dịch...) không. Phần tử của GGQuiz: gốc #root, cổng (portal) do React tạo — mang khóa `__react...` —
 * và phần tử tự gắn `data-gg-own`. Nhận một đối tượng thường để kiểm thử được ngoài trình duyệt.
 * @param {{ tagName: string, id?: string, ownKeys?: string[], own?: boolean }} node
 */
export function isForeignElement({ tagName = "", id = "", ownKeys = [], own = false } = {}) {
  const tag = String(tagName).toUpperCase();
  if (!tag || SAFE_TAGS.has(tag)) return false;
  if (id === "root" || own) return false;
  // Lớp báo lỗi của Vite khi phát triển
  if (tag === "VITE-ERROR-OVERLAY") return false;
  return !ownKeys.some((key) => key.startsWith("__react"));
}

/** Lý do khóa ưu tiên khi có nhiều dấu hiệu cùng lúc. */
export function lockReasonOf({ framed = false, translated = false, sidebar = false, squeezed = false, unfocused = false } = {}) {
  if (framed) return "framed";
  if (translated) return "translate";
  if (sidebar || squeezed) return "sidebar";
  if (unfocused) return "focus";
  return null;
}
