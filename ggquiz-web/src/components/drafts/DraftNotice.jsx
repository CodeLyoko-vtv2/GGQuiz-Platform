import { FileClock, Trash2 } from "lucide-react";
import { t } from "../../i18n";

function DraftNotice({ onClear }) {
  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 dark:border-gg-border dark:bg-white/5"
    >
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-purple-800 dark:text-white">
        <FileClock className="h-4 w-4 shrink-0" />
        {t("Đã khôi phục từ bản nháp")}
      </p>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-white/10"
      >
        <Trash2 className="h-3.5 w-3.5" />
        {t("Xóa nháp")}
      </button>
    </div>
  );
}

export default DraftNotice;
