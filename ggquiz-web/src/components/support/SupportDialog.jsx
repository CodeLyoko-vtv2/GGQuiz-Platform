import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { t } from "../../i18n";

/**
 * Khung hộp thoại của Trung tâm trợ giúp và biểu mẫu báo cáo. Bấm nền không đóng (kẻo mất nội dung đang gõ);
 * đóng bằng nút ✕ hoặc Esc. `busy`: đang gửi thì không cho đóng.
 */
function SupportDialog({ title, eyebrow, onClose, onBack, busy = false, wide = false, actions = null, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    ref.current?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      // Đang xem ảnh lớn thì Esc chỉ đóng ảnh
      if (event.key !== "Escape" || busy || document.querySelectorAll('[aria-modal="true"]').length > 1) return;
      onClose();
    };
    // Pha bắt: chạy trước bộ xử lý của ảnh lớn, lúc ảnh còn trên trang nên mới đếm đúng
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [busy, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-3 sm:p-4">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`gg-dialog flex max-h-[92vh] w-full flex-col shadow-2xl outline-none ${wide ? "max-w-4xl" : "max-w-lg"}`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-gg-border px-5 py-4">
          <div className="min-w-0">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                disabled={busy}
                className="inline-flex items-center gap-1 text-xs font-bold text-gg-accent-text hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t("Quay lại")}
              </button>
            ) : (
              <p className="text-xs font-bold tracking-wide text-gg-accent-text uppercase">{eyebrow}</p>
            )}
            <h2 className="mt-0.5 font-display text-xl font-bold tracking-wide text-gg-text">{title}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          {actions}
          <button type="button" onClick={onClose} disabled={busy} className="gg-tool h-9 w-9" aria-label={t("Đóng")}>
            <X className="h-5 w-5" />
          </button>
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export default SupportDialog;
