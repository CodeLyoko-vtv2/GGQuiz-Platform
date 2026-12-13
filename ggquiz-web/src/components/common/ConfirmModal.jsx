import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { t } from "../../i18n";
import ThematicLoader from "./ThematicLoader";

/** Hộp thoại xác nhận cho thao tác không hoàn tác được (không phải xóa — xóa đã có ConfirmDeleteModal). */
function ConfirmModal({ open, title, message, confirmLabel = t("Đồng ý"), loading = false, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onCancelRef.current = onCancel;
  });

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    cancelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancelRef.current?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="gg-dialog w-full max-w-md p-6 shadow-2xl"
      >
        <h2 className="text-lg font-extrabold">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-gg-muted">{message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="gg-btn px-4 py-2 text-sm disabled:opacity-50"
          >
            {t("Hủy")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="gg-btn-primary px-4 py-2 text-sm disabled:opacity-50"
          >
            {loading ? <ThematicLoader size="inline" /> : null}
            {loading ? t("Đang xử lý...") : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ConfirmModal;
