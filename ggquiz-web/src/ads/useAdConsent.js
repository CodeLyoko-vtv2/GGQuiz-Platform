// Lựa chọn cookie quảng cáo của người dùng, đồng bộ giữa máy này và tài khoản (PATCH /users/profile, adConsent).
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../api/client";
import { useUserSettings } from "../context/UserSettingsContext";
import { t } from "../i18n";
import {
  closeConsentSettings,
  isConsentPending,
  isEditingConsent,
  markConsentSaved,
  readAdConsent,
  setAdConsent,
  subscribeAdConsent,
} from "./adConsent";

const OLD_SERVER = "OLD_SERVER";

/** Lựa chọn hiện tại, banner có đang mở để sửa không, và `choose` (lưu trên máy rồi lên tài khoản). */
export default function useAdConsent() {
  const { user, persist } = useUserSettings();
  const consent = useSyncExternalStore(subscribeAdConsent, readAdConsent);
  const editing = useSyncExternalStore(subscribeAdConsent, isEditingConsent);
  const loggedIn = Boolean(user?.id);

  const save = useCallback(
    async (value) => {
      const saved = await persist({ adConsent: value });
      // Máy chủ chưa biết trường này (chưa khởi động lại): giữ đánh dấu chờ để lần sau gửi lại
      if (saved?.adConsent !== value) throw new Error(OLD_SERVER);
      if (readAdConsent() === value) markConsentSaved();
    },
    [persist]
  );

  const choose = useCallback(
    async (value) => {
      setAdConsent(value, { pending: true });
      closeConsentSettings();
      if (!loggedIn) return;
      try {
        await save(value);
      } catch (error) {
        toast.error(
          error.message === OLD_SERVER
            ? t("Máy chủ đang chạy bản cũ nên chưa lưu được lựa chọn cookie vào tài khoản. Hãy khởi động lại backend.")
            : getApiErrorMessage(error)
        );
      }
    },
    [loggedIn, save]
  );

  return { consent, editing, choose, save, loggedIn, accountConsent: user?.adConsent ?? null, userId: user?.id };
}

/**
 * Đồng bộ khi đăng nhập và khi giá trị trên tài khoản đổi: lựa chọn chưa lưu trên máy (hoặc tài khoản chưa có
 * lựa chọn) thì gửi lên, mỗi giá trị một lần trong phiên; còn lại thì máy này theo tài khoản. Lựa chọn mới do
 * `choose` tự gửi. Chỉ dùng ở một nơi (AdConsentBanner).
 */
export function useAdConsentSync() {
  const { save, loggedIn, accountConsent, userId } = useAdConsent();
  const tried = useRef("");

  useEffect(() => {
    if (!loggedIn) return;
    const local = readAdConsent();
    if (local && (isConsentPending() || !accountConsent)) {
      if (local === accountConsent) {
        markConsentSaved();
        return;
      }
      const attempt = `${userId}:${local}`;
      if (tried.current === attempt) return;
      tried.current = attempt;
      // Đồng bộ nền: lỗi để lại đánh dấu chờ (gửi lại ở lần tải trang sau), không làm phiền bằng thông báo
      save(local).catch((error) => console.warn("Chưa lưu được lựa chọn cookie lên tài khoản:", error.message));
      return;
    }
    if (accountConsent && accountConsent !== local) setAdConsent(accountConsent, { pending: false });
  }, [loggedIn, userId, accountConsent, save]);
}
