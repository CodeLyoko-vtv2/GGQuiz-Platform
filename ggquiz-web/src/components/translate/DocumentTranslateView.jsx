import { Download, ExternalLink, FileText, X } from "lucide-react";
import { getLanguageLabel } from "../../data/languages";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const primaryClass =
  "inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-blue-600";
const secondaryClass =
  "inline-flex h-11 items-center gap-2 rounded-lg border border-blue-200 px-5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent";

function formatSize(bytes) {
  const mb = bytes / 1024 / 1024;
  if (mb >= 1) return `${mb.toLocaleString(intlLocale(), { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString(intlLocale())} KB`;
}

/** Thẻ tệp và hai nút lấy bản dịch PDF (`pdfUrl` rỗng khi chưa sẵn sàng). */
function DocumentTranslateView({ file, translating, creating, error, pdfUrl, targetLang, onClose }) {
  const downloadName = `${file.name.replace(/\.[^.]+$/, "") || "tai-lieu"}-${targetLang}.pdf`;
  const busyText = translating ? t("Đang dịch tài liệu...") : creating ? t("Đang tạo tệp PDF...") : "";

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-5 overflow-y-auto px-4 py-10 [justify-content:safe_center] md:min-h-[320px]">
      <div className="flex w-full max-w-md items-center gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <FileText className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-800" title={file.name}>
            {file.name}
          </p>
          <p className="text-xs text-slate-500">{formatSize(file.size)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center self-start rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
          title={t("Xóa tệp")}
          aria-label={t("Xóa tệp")}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {pdfUrl ? (
          <>
            <a href={pdfUrl} download={downloadName} className={primaryClass}>
              <Download className="h-4 w-4" />
              {t("Tải bản dịch xuống")}
            </a>
            <a href={pdfUrl} target="_blank" rel="noopener" className={secondaryClass}>
              <ExternalLink className="h-4 w-4" />
              {t("Mở bản dịch")}
            </a>
          </>
        ) : (
          <>
            <button type="button" disabled className={primaryClass}>
              <Download className="h-4 w-4" />
              {t("Tải bản dịch xuống")}
            </button>
            <button type="button" disabled className={secondaryClass}>
              <ExternalLink className="h-4 w-4" />
              {t("Mở bản dịch")}
            </button>
          </>
        )}
      </div>

      <p
        role="status"
        className={`flex min-h-5 items-center gap-2 text-center text-sm ${error ? "text-red-600" : "text-slate-500"}`}
      >
        {error ? (
          error
        ) : busyText ? (
          <>
            <ThematicLoader size="inline" />
            {busyText}
          </>
        ) : pdfUrl ? (
          t("Bản dịch {getLanguageLabel} đã sẵn sàng.", { getLanguageLabel: getLanguageLabel(targetLang) })
        ) : null}
      </p>
    </div>
  );
}

export default DocumentTranslateView;
