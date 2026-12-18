import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { t } from "../../i18n";

/** Hộp thoại hỏi lưu bản nháp khi rời trang tạo mới. subject: "bộ thẻ" | "bí kíp". */
function DraftDialog({ open, subject, busy, onClose, onDiscard, onSave }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const title = t("Lưu {subject} này làm bản nháp?", { subject });

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="gg-dialog w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="relative border-b border-slate-200 px-12 py-4 text-center dark:border-gg-border">
          <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label={t("Đóng và tiếp tục soạn thảo")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="px-6 py-5 text-sm leading-relaxed text-slate-600 dark:text-gg-muted">
          {t("Nếu bỏ bây giờ, bạn sẽ mất {subject} này.", { subject })}
        </p>
        <div className="flex flex-wrap items-center justify-end gap-2 px-6 pb-5">
          <button
            type="button"
            onClick={onDiscard}
            disabled={busy}
            className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-60 dark:hover:!bg-white/10"
          >
            {t("Xóa bản nháp")}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onSave}
            disabled={busy}
            className="rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:opacity-60"
          >
            {busy ? t("Đang lưu...") : t("Lưu bản nháp")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default DraftDialog;
