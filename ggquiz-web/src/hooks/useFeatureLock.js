import { useCallback } from "react";
import { isTokenValid } from "../api/client";
import { openUnlock } from "../components/shop/unlockStore";
import { useUserSettings } from "../context/UserSettingsContext";

/**
 * Khách xem như chưa mở khóa. Người đã đăng nhập mà hồ sơ chưa có danh sách mở khóa (máy chủ bản cũ,
 * không mua được) thì không chặn.
 */
export const isFeatureLocked = (feature, unlocked) =>
  !isTokenValid() || (Array.isArray(unlocked) && !unlocked.includes(feature));

/** { locked, open } của một tính năng. */
export default function useFeatureLock(feature) {
  const { user } = useUserSettings();
  const locked = isFeatureLocked(feature, user?.unlockedFeatures);
  const open = useCallback(() => openUnlock(feature), [feature]);
  return { locked, open };
}
