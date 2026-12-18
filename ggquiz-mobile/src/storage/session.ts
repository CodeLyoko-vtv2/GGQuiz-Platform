// Lưu token đăng nhập an toàn: Keychain / Keystore (expo-secure-store) trên điện thoại,
// localStorage khi chạy bản xem thử trên web (secure-store không có trên web).
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "ggquiz_token";
const isWeb = Platform.OS === "web";

export async function readToken(): Promise<string | null> {
  try {
    if (isWeb) return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function writeToken(token: string): Promise<void> {
  if (isWeb) return void globalThis.localStorage?.setItem(TOKEN_KEY, token);
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  try {
    if (isWeb) return void globalThis.localStorage?.removeItem(TOKEN_KEY);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // không có gì để xóa
  }
}

/** Tùy chọn không nhạy cảm (phong cách, sáng/tối, ngôn ngữ) và bản chép hồ sơ để mở app nhanh. */
export const prefs = {
  get: (key: string) => AsyncStorage.getItem(key).catch(() => null),
  set: (key: string, value: string) => AsyncStorage.setItem(key, value).catch(() => {}),
  remove: (key: string) => AsyncStorage.removeItem(key).catch(() => {}),
};
