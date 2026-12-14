import { useCallback } from "react";
import { isTokenValid } from "../api/client";
import { openUnlock } from "../components/shop/unlockStore";
import { useUserSettings } from "../context/UserSettingsContext";

/**
 * { locked, open }. Khách xem như chưa mở khóa. Người đã đăng nhập mà hồ sơ chưa có danh sách
 * mở khóa (máy chủ bản cũ, không mua được) thì không chặn.
 */
export default function useFeatureLock(feature) {
  const { user } = useUserSettings();
  const list = user?.unlockedFeatures;
  const locked = !isTokenValid() || (Array.isArray(list) && !list.includes(feature));
  const open = useCallback(() => openUnlock(feature), [feature]);
  return { locked, open };
}
