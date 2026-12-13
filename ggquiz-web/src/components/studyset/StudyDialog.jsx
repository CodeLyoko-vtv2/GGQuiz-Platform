import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { t } from "../../i18n";

const FOCUSABLE = "button:not(:disabled), [href], input:not(:disabled), [tabindex]:not([tabindex='-1'])";

/**
 * Khung hộp thoại của trang bộ thẻ: Escape hoặc bấm nền để đóng, giữ tiêu điểm bên trong,
 * đóng thì trả tiêu điểm về nút đã mở. Phần tử có `data-autofocus` được chọn sẵn.
 */
export default function StudyDialog({ title, subtitle, eyebrow, onClose, children }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement;
    const panel = panelRef.current;
    (panel.querySelector("[data-autofocus]") || panel).focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = [...panel.querySelectorAll(FOCUSABLE)];
      const edge = event.shiftKey ? items[0] : items.at(-1);
      if (document.activeElement === edge || !panel.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? items.at(-1) : items[0])?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className="gg-study-backdrop"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="gg-study-dialog gg-dialog"
      >
        <header className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow ? <p className="gg-study-eyebrow">{eyebrow}</p> : null}
            <h2 id={titleId} className="text-2xl font-extrabold">
              {title}
            </h2>
            {subtitle ? <p className="mt-1 text-sm text-gg-muted">{subtitle}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="gg-tool h-9 w-9" aria-label={t("Đóng")}>
            <X className="h-5 w-5" />
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.body
  );
}
