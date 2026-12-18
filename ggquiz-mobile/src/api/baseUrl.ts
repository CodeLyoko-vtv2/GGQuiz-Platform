// Địa chỉ backend. Thứ tự ưu tiên:
//  1. EXPO_PUBLIC_API_URL (tệp .env.local) – dùng khi backend ở máy chủ khác.
//  2. Đang chạy `expo start`: lấy IP của máy chạy Metro (cùng Wi-Fi với điện thoại) + cổng 5000,
//     nên điện thoại thật không phải gõ IP LAN bằng tay.
//  3. Giả lập Android: 10.0.2.2 (máy chủ của emulator). Còn lại: localhost.
import { Platform } from "react-native";
import Constants from "expo-constants";

const BACKEND_PORT = 5000;

export function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const hostUri = Constants.expoConfig?.hostUri ?? "";
  const devHost = hostUri.split(":")[0];
  if (devHost && Platform.OS !== "web") return `http://${devHost}:${BACKEND_PORT}/api`;

  if (Platform.OS === "android") return `http://10.0.2.2:${BACKEND_PORT}/api`;
  return `http://localhost:${BACKEND_PORT}/api`;
}

export const API_URL = resolveApiUrl();
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, "");

/** Đường dẫn tệp do máy chủ lưu (ảnh thẻ...) thành địa chỉ đầy đủ; địa chỉ web / data URL giữ nguyên. */
export function mediaUrl(path?: string | null): string {
  if (!path) return "";
  if (/^(https?:|data:|blob:|file:)/i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}
