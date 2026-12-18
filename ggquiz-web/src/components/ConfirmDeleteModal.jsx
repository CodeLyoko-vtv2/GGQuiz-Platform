import { useEffect } from "react";
import { Trash2 } from "lucide-react";
import { t } from "../i18n";
import ThematicLoader from "./common/ThematicLoader";

function ConfirmDeleteModal({ title, itemName, warning, loading, onCancel, onConfirm }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loading, onCancel]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="gg-dialog w-full max-w-md p-6 text-center shadow-2xl"
      >
        <div className="mb-4 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <Trash2 className="h-8 w-8" />
          </div>
        </div>

        <h2 className="text-xl font-extrabold text-gray-900">{title}</h2>
        <p className="mt-2 text-base font-semibold break-words text-gray-900">
          “{itemName}”
        </p>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">{warning}</p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={loading}
            onClick={onCancel}
            className="rounded-full bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {t("Hủy")}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <ThematicLoader size="inline" className="mr-2" /> : null}
            {loading ? t("Đang xóa...") : t("Xóa")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDeleteModal;
