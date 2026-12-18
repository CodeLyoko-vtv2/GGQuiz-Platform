import { Download, ExternalLink, FileText, X } from "lucide-react";
import { getLanguageLabel } from "../../data/languages";
import { intlLocale, t } from "../../i18n";
import BreadStage from "./BreadStage";

const primaryClass = "gg-btn-primary h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-45";
const secondaryClass = "gg-btn h-11 px-5 text-sm disabled:cursor-not-allowed disabled:opacity-45";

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
    <BreadStage
      icon={FileText}
      title={t("Lát bánh tài liệu")}
      busy={translating || creating}
      pulse={pdfUrl}
    >
      <div className="flex w-full max-w-md items-center gap-3 border border-gg-border bg-gg-panel p-4 text-left">
        <span className="gg-loaf-drop__icon !h-12 !w-12 shrink-0">
          <FileText className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gg-text" title={file.name}>
            {file.name}
          </p>
          <p className="text-xs text-gg-muted">{formatSize(file.size)}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="gg-tool h-9 w-9 shrink-0 self-start"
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

      {busyText && !error ? (
        <div className="gg-loaf-progress" role="progressbar" aria-label={busyText}>
          <span />
        </div>
      ) : null}

      <p
        role="status"
        className={`flex min-h-5 items-center gap-2 text-center text-sm ${error ? "text-gg-danger-text" : "text-gg-muted"}`}
      >
        {error ? (
          error
        ) : busyText ? (
          busyText
        ) : pdfUrl ? (
          t("Bản dịch {getLanguageLabel} đã sẵn sàng.", { getLanguageLabel: getLanguageLabel(targetLang) })
        ) : null}
      </p>
    </BreadStage>
  );
}

export default DocumentTranslateView;
