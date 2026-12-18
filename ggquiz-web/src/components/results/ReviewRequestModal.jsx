import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { APPEAL_REASON_MAX } from "../../domain/appealDraft";
import { t } from "../../i18n";

/**
 * Hộp thoại nhập lý do đề nghị phúc khảo một câu, để thêm câu đó vào đơn phúc khảo nháp (chưa gửi đi).
 * `target` = { questionId, label, reason? }; null thì đóng. Có `reason` sẵn là đang sửa lý do đã thêm.
 * Nơi dùng đặt `key` theo câu để mỗi lần mở là một ô nhập mới.
 */
function ReviewRequestModal({ target, onClose, onSubmit }) {
  const [reason, setReason] = useState(target?.reason || "");
  const inputRef = useRef(null);
  const closeRef = useRef(onClose);
  const open = Boolean(target);
  const editing = Boolean(target?.reason);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    const field = inputRef.current;
    if (field) {
      field.focus();
      // Sửa lý do đã có: đặt con trỏ ở cuối để viết tiếp, không chèn lên đầu
      const end = field.value.length;
      field.setSelectionRange(end, end);
    }
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (!open) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const text = reason.trim();
    if (!text) return;
    onSubmit(target.questionId, text);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={t("Đề nghị phúc khảo {label}", { label: target.label })}
        className="gg-dialog w-full max-w-lg p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold">{t("Đề nghị phúc khảo {label}", { label: target.label })}</h2>
          <button type="button" onClick={onClose} aria-label={t("Đóng")} className="p-1 text-gg-muted hover:text-gg-text">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-gg-muted">
          {t("Câu này được thêm vào đơn phúc khảo nháp. Bạn có thể sửa hoặc gỡ trước khi gửi cả đơn một lần.")}
        </p>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-semibold">{t("Lý do đề nghị chấm lại")}</span>
          <textarea
            ref={inputRef}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={APPEAL_REASON_MAX}
            rows={5}
            required
            placeholder={t("Nêu rõ chỗ bạn cho là chấm chưa đúng...")}
            className="w-full resize-y border border-gg-border px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </label>
        <p className="mt-1 text-right text-xs text-gg-muted tabular-nums">
          {reason.length}/{APPEAL_REASON_MAX}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="gg-btn px-4 py-2 text-sm">
            {t("Hủy")}
          </button>
          <button type="submit" disabled={!reason.trim()} className="gg-btn-primary px-4 py-2 text-sm disabled:opacity-40">
            {editing ? t("Lưu lý do") : t("Thêm vào đơn phúc khảo")}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}

export default ReviewRequestModal;
