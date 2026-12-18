import { create as createAxios, type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_URL } from "./baseUrl";
import { clearToken, readToken } from "../storage/session";
import { isTokenValid } from "../domain/jwt";

export { errorMessage, apiErrorKind } from "./errors";

const api = createAxios({
  baseURL: API_URL,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

// Token đọc từ bộ nhớ (cập nhật khi đăng nhập / đăng xuất) để interceptor không phải chờ SecureStore mỗi lần.
let memoryToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
let rewardHandler: ((reward: { xp?: number; coin?: number }) => void) | null = null;

export const setMemoryToken = (token: string | null) => {
  memoryToken = token;
};
export const onUnauthorized = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};
export const onReward = (handler: typeof rewardHandler) => {
  rewardHandler = handler;
};
export async function loadStoredToken(): Promise<string | null> {
  const stored = await readToken();
  memoryToken = stored && isTokenValid(stored) ? stored : null;
  if (stored && !memoryToken) await clearToken();
  return memoryToken;
}

const timeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh";
  } catch {
    return "Asia/Ho_Chi_Minh";
  }
};

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Máy chủ tính ranh giới ngày theo múi giờ này
  config.headers.set("X-Timezone", timeZone());
  if (memoryToken && isTokenValid(memoryToken)) config.headers.set("Authorization", `Bearer ${memoryToken}`);
  return config;
});

api.interceptors.response.use(
  (response) => {
    const reward = response.data?.reward;
    if (reward && (reward.xp || reward.coin)) rewardHandler?.(reward);
    return response;
  },
  (error: AxiosError) => {
    // Chỉ 401 mới là hết phiên; 403/429/lỗi mạng giữ nguyên đăng nhập
    if (error.response?.status === 401 && !(error.config as { skipAuthHandler?: boolean } | undefined)?.skipAuthHandler) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  },
);

declare module "axios" {
  interface AxiosRequestConfig {
    /** Không đăng xuất khi gặp 401 (đăng nhập sai, v.v.). */
    skipAuthHandler?: boolean;
  }
}

export default api;
