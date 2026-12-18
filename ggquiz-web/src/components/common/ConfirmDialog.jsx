import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { t } from "../../i18n";
import ThematicLoader from "./ThematicLoader";

/**
 * Hộp thoại xác nhận mang giao diện GGQuiz (`gg-dialog`, theo phong cách và chế độ Sáng / Tối), thay cho
 * `window.confirm`. Esc hoặc bấm nền tối = hủy; con trỏ đặt sẵn ở nút hủy để Enter không lỡ tay xác nhận.
 *
 * `tone="danger"`: thao tác mất dữ liệu (thoát bài thi, hủy phòng thi) có biểu tượng cảnh báo.
 */
function ConfirmDialog({
  open,
  title,
  message,
  children,
  confirmLabel = t("Đồng ý"),
  cancelLabel = t("Hủy"),
  tone = "default",
  loading = false,
  onCancel,
  onConfirm,
}) {
  const cancelRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  const titleId = useId();
  const messageId = useId();
  useEffect(() => {
    onCancelRef.current = onCancel;
  });

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    cancelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      // Không để Esc lọt xuống trang (phòng thi, trình đọc sách... cũng nghe phím Esc)
      event.stopPropagation();
      onCancelRef.current?.();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const danger = tone === "danger";

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 px-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) onCancel?.();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        className="gg-dialog w-full max-w-md p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          {danger ? (
            <span className="gg-confirm__icon mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
              <AlertTriangle className="h-5 w-5" />
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-display text-lg font-extrabold text-gg-text">
              {title}
            </h2>
            {message ? (
              <p id={messageId} className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-gg-muted">
                {message}
              </p>
            ) : null}
            {children}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="gg-btn px-4 py-2 text-sm disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`gg-btn-primary px-4 py-2 text-sm disabled:opacity-50 ${danger ? "gg-btn-danger" : ""}`}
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

export default ConfirmDialog;
