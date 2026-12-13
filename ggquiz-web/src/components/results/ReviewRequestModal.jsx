import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { t } from "../../i18n";

const MAX_REASON = 1000;

/**
 * Hộp thoại gửi phúc khảo. `target` = { questionId, label }; null thì đóng.
 * onSubmit trả về true khi gửi xong; lỗi thì giữ hộp thoại để không mất lý do đã gõ.
 */
function ReviewRequestModal({ target, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const closeRef = useRef(onClose);
  const open = Boolean(target);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    setReason("");
    inputRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = reason.trim();
    if (!text || sending) return;
    setSending(true);
    const sent = await onSubmit(target.questionId, text);
    setSending(false);
    if (sent) onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={t("Gửi yêu cầu phúc khảo")}
        className="gg-dialog w-full max-w-lg p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold">{t("Phúc khảo {label}", { label: target.label })}</h2>
          <button type="button" onClick={onClose} aria-label={t("Đóng")} className="p-1 text-gg-muted hover:text-gg-text">
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-semibold">{t("Lý do đề nghị chấm lại")}</span>
          <textarea
            ref={inputRef}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={MAX_REASON}
            rows={5}
            required
            placeholder={t("Nêu rõ chỗ bạn cho là chấm chưa đúng...")}
            className="w-full resize-y border border-gg-border px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>
        <p className="mt-1 text-right text-xs text-gg-muted tabular-nums">
          {reason.length}/{MAX_REASON}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="gg-btn px-4 py-2 text-sm">
            {t("Hủy")}
          </button>
          <button
            type="submit"
            disabled={sending || !reason.trim()}
            className="gg-btn-primary px-4 py-2 text-sm disabled:opacity-40"
          >
            {sending ? t("Đang gửi...") : t("Gửi yêu cầu")}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

export default ReviewRequestModal;
