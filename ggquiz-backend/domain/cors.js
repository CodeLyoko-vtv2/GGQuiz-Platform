/**
 * Chính sách CORS (thuần). Origin được phép = FRONTEND_URL + ADMIN_URL + CORS_ORIGINS (phân tách bằng dấu phẩy).
 * Biến nào bỏ trống thì dùng cổng dev mặc định của web (5173) và admin (5174).
 * Ngoài production còn cho localhost / 127.0.0.1 (mọi cổng, kể cả Expo) và địa chỉ mạng LAN để thử trên điện thoại.
 * Yêu cầu không có header Origin (Postman, curl, ứng dụng mobile gốc, webhook cổng thanh toán) luôn được qua.
 */
const DEFAULT_WEB = "http://localhost:5173";
const DEFAULT_ADMIN = "http://localhost:5174";

/** "https://a.com/" -> "https://a.com"; chuỗi không phải URL thì giữ nguyên để so khớp thô. */
function normalizeOrigin(value) {
  const text = String(value || "").trim().replace(/\/+$/, "");
  try {
    return new URL(text).origin;
  } catch {
    return text;
  }
}

function splitList(raw) {
  return String(raw || "").split(",").map(normalizeOrigin).filter(Boolean);
}

function allowedOrigins(env = process.env) {
  const list = [
    normalizeOrigin(env.FRONTEND_URL || DEFAULT_WEB),
    normalizeOrigin(env.ADMIN_URL || DEFAULT_ADMIN),
    ...splitList(env.CORS_ORIGINS),
  ];
  return [...new Set(list)];
}

const LOCAL_HOST = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const LAN_HOST = /^https?:\/\/(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

function isOriginAllowed(origin, env = process.env) {
  if (!origin) return true;
  const normalized = normalizeOrigin(origin);
  if (allowedOrigins(env).includes(normalized)) return true;
  if (env.NODE_ENV === "production") return false;
  return LOCAL_HOST.test(normalized) || LAN_HOST.test(normalized);
}

module.exports = { allowedOrigins, isOriginAllowed, normalizeOrigin };
