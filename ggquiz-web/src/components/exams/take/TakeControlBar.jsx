import { CheckCircle2, ChevronLeft, ChevronRight, LogOut } from "lucide-react";
import { t } from "../../../i18n";

/**
 * Thanh điều khiển dưới cùng của phòng thi:
 * trái "Thoát bài thi" · giữa "< Câu trước" và "Câu tiếp theo >" · phải "Nộp bài".
 * `exit` và `submit` là { label, onClick, disabled } (submit.tone "indigo" khi không phải nút nộp); trang xem lại bài truyền nhãn khác cho cùng hai vị trí.
 */
function TakeControlBar({ exit, submit, onPrev, onNext, hasPrev, hasNext, status }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-gg-panel/95 px-3 py-3 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur sm:px-6">
      <div className="mx-auto grid max-w-7xl grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <div className="flex justify-start">
          <button
            type="button"
            onClick={exit.onClick}
            disabled={exit.disabled}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-600 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            {exit.label}
          </button>
        </div>

        <div className="order-3 col-span-2 flex items-center justify-center gap-2 sm:order-none sm:col-span-1">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            {t("Câu trước")}
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t("Câu tiếp theo")}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={submit.onClick}
            disabled={submit.disabled}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md transition disabled:cursor-not-allowed disabled:opacity-60 ${
              submit.tone === "indigo" ? "bg-indigo-600 hover:bg-indigo-700" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {submit.label}
          </button>
        </div>
      </div>
      {status ? <p className="mx-auto mt-1 max-w-7xl text-center text-[11px] text-gray-400 sm:text-left">{status}</p> : null}
    </div>
  );
}

export default TakeControlBar;
