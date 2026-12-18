import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export function decodeJwtPayload(token) {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((char) => `%${`00${char.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// "Ghi nhớ đăng nhập": phiên nằm ở localStorage (còn sau khi đóng trình duyệt);
// không chọn thì nằm ở sessionStorage và mất khi đóng thẻ. Đọc thì ưu tiên phiên của thẻ hiện tại.
const TOKEN_KEY = "admin_token";
const USER_KEY = "admin_user";
const stores = () => [sessionStorage, localStorage];

const readKey = (key) => {
  for (const store of stores()) {
    try {
      const value = store.getItem(key);
      if (value) return value;
    } catch {
      // Trình duyệt chặn bộ nhớ: coi như chưa đăng nhập
    }
  }
  return null;
};

export const getToken = () => readKey(TOKEN_KEY);

/** Địa chỉ trang người học, cho mục "Về trang người dùng". */
export const WEB_URL = import.meta.env.VITE_WEB_URL || "http://localhost:5173";

export function isTokenValid(token = getToken()) {
  if (!token) return false;
  const payload = decodeJwtPayload(token);
  if (!payload) return false;
  if (payload.exp && payload.exp * 1000 <= Date.now()) return false;
  return true;
}

export function clearAuthSession() {
  for (const store of stores()) {
    try {
      store.removeItem(TOKEN_KEY);
      store.removeItem(USER_KEY);
    } catch {
      // Không có gì để xóa
    }
  }
}

// Trang không cần phiên: 401 ở đây không đẩy về trang đăng nhập
const PUBLIC_PATHS = ["/login", "/forgot-password", "/reset-password"];
const PUBLIC_API = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

api.interceptors.request.use((config) => {
  // Máy chủ nhóm thống kê theo ngày của múi giờ này
  config.headers["X-Timezone"] = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const token = getToken();
  if (token && isTokenValid(token)) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (token && !isTokenValid(token)) {
    clearAuthSession();
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = String(error.config?.url || "");
    if (status === 401 && !PUBLIC_API.some((path) => url.includes(path))) {
      clearAuthSession();
      if (!PUBLIC_PATHS.some((path) => window.location.pathname.startsWith(path))) {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    (Array.isArray(error.response?.data?.errors)
      ? error.response.data.errors.join(", ")
      : null) ||
    error.message ||
    "Đã xảy ra lỗi. Vui lòng thử lại."
  );
}

/**
 * Lưu phiên. `remember`: true → localStorage, false → sessionStorage; bỏ trống thì giữ nơi đang lưu
 * (cập nhật hồ sơ không làm đổi lựa chọn "Ghi nhớ đăng nhập").
 */
export function saveAuthSession({ token, user, remember }) {
  const current = (() => {
    try {
      return sessionStorage.getItem(TOKEN_KEY) ? sessionStorage : localStorage;
    } catch {
      return localStorage;
    }
  })();
  const store = remember === undefined ? current : remember ? localStorage : sessionStorage;
  if (token) clearAuthSession();
  try {
    if (token) store.setItem(TOKEN_KEY, token);
    if (user) store.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Trình duyệt chặn lưu: phiên chỉ còn trong bộ nhớ của trang này
  }
}

export function getStoredUser() {
  try {
    const raw = readKey(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

export function mediaUrl(path) {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function uploadAdminFile(kind, file) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post("/admin/upload", form, {
    params: { kind },
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export default api;
