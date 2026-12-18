import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { Link2, X } from "lucide-react";
import toast from "react-hot-toast";
import { t } from "../i18n";

/**
 * Hộp thoại "Quyền riêng tư" dùng chung cho đề thi, học phần và thư mục.
 * Vẽ thẳng vào body để nằm trên cả hộp thoại đang mở nó (cửa sổ tạo/sửa thư mục).
 */
function VisibilityModal({
  open,
  value,
  options,
  description,
  onClose,
  onConfirm,
  shareUrl,
  noLinkMessage,
}) {
  const [draft, setDraft] = useState(value);
  const name = useId();

  useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      // Chỉ đóng hộp thoại này, không đóng luôn cửa sổ phía sau
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const handleDone = () => {
    if (!draft) {
      toast.error(t("Hãy chọn một quyền riêng tư trước khi xác nhận."));
      return;
    }
    onConfirm(draft);
    onClose();
  };

  const handleCopy = async () => {
    if (!shareUrl) {
      toast.error(noLinkMessage);
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success(t("Đã sao chép đường liên kết."));
    } catch {
      toast.error(t("Không thể sao chép liên kết. Hãy thử lại."));
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
      <button
        type="button"
        aria-label={t("Đóng")}
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("Quyền riêng tư")}
        className="gg-dialog relative max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto p-6 shadow-2xl sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label={t("Đóng")}
        >
          <X className="h-4 w-4" />
        </button>
        <h2 className="text-lg font-extrabold text-slate-900">{t("Quyền riêng tư")}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>

        <div className="mt-5 space-y-2">
          {options.map((option) => {
            const checked = draft === option.id;
            return (
              <label
                key={option.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3 transition ${
                  checked
                    ? "border-purple-500 bg-purple-50"
                    : "border-slate-200 bg-white hover:border-purple-200"
                }`}
              >
                <input
                  type="radio"
                  name={name}
                  value={option.id}
                  checked={checked}
                  onChange={() => setDraft(option.id)}
                  className="mt-1 h-4 w-4 accent-purple-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-900">{option.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                    {option.hint}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Link2 className="h-4 w-4" />
          {t("Sao chép đường liên kết")}
        </button>

        <button
          type="button"
          onClick={handleDone}
          className="mt-3 w-full rounded-xl bg-purple-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-purple-700"
        >
          Xong
        </button>
      </div>
    </div>,
    document.body
  );
}

export default VisibilityModal;
