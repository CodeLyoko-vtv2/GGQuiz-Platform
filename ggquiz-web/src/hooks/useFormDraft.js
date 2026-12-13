import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { currentAccountId } from "../components/ai/aiActiveChat";
import { dbDelete, dbGet, dbSet } from "../utils/localDb";
import { t } from "../i18n";

/**
 * Bản nháp của một biểu mẫu tạo mới, riêng cho từng tài khoản đăng nhập.
 * `onRestore` được gọi một lần nếu có bản nháp đã lưu. kind = null để tắt (chế độ chỉnh sửa).
 */
function useFormDraft(kind, onRestore) {
  const [accountId] = useState(currentAccountId);
  const key = kind ? `draft:${kind}:${accountId}` : null;
  const [ready, setReady] = useState(!key);
  const [restored, setRestored] = useState(false);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    dbGet(key)
      .then((draft) => {
        if (cancelled || !draft?.data) return;
        onRestoreRef.current(draft.data);
        setRestored(true);
      })
      .catch((error) => {
        console.warn("Không đọc được bản nháp:", error);
        if (!cancelled) toast.error(t("Không đọc được bản nháp đã lưu."));
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const save = useCallback((data) => dbSet(key, { savedAt: Date.now(), data }), [key]);

  const clear = useCallback(async () => {
    if (!key) return;
    await dbDelete(key);
    setRestored(false);
  }, [key]);

  return { ready, restored, save, clear };
}

export default useFormDraft;
