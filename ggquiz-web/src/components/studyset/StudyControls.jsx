import { Check, ChevronLeft, ChevronRight, Filter, Pause, Play, Settings, Shuffle, Undo2, X } from "lucide-react";
import { t } from "../../i18n";

function Tool({ label, title = label, className = "h-11 w-11", icon: Icon, iconClassName = "h-5 w-5", ...props }) {
  return (
    <button type="button" data-sfx aria-label={label} title={title} className={`gg-tool ${className}`} {...props}>
      <Icon className={iconClassName} aria-hidden="true" />
    </button>
  );
}

/**
 * Thanh điều khiển dưới sân khấu bài. Duyệt từ vựng: ‹ › và tự chuyển;
 * phân loại: ✕ ✓ và hoàn tác. Hai nút phân loại không có `data-sfx` vì chúng có tiếng riêng.
 */
export default function StudyControls({
  mode,
  index,
  total,
  busy,
  shuffled,
  autoplay,
  canUndo,
  onOpenModes,
  onBrowse,
  onDecide,
  onUndo,
  onToggleAutoplay,
  onShuffle,
  onOpenOptions,
}) {
  const sorting = mode === "classify";

  return (
    <div className="mx-auto mt-3 grid w-full max-w-4xl grid-cols-2 items-center gap-2 @[400px]:grid-cols-[auto_minmax(0,1fr)_auto] @[520px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @[520px]:gap-4">
      <div className="justify-self-start">
        <button
          type="button"
          data-sfx
          onClick={onOpenModes}
          aria-haspopup="dialog"
          title={t("Chọn cách phân loại")}
          className="gg-tool h-11 gap-2 px-3 text-sm font-semibold sm:px-4"
        >
          <Filter className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only @[520px]:not-sr-only @[520px]:whitespace-nowrap">{t("Chọn cách phân loại")}</span>
        </button>
      </div>

      <div className="order-first col-span-2 flex items-center justify-center gap-3 @[400px]:order-none @[400px]:col-span-1 @[520px]:gap-4">
        {sorting ? (
          <button
            type="button"
            onClick={() => onDecide("learning")}
            disabled={busy}
            aria-label={t("Đang học")}
            title={t("Đang học")}
            className="gg-tool gg-tool--learning gg-tool--decide"
          >
            <X className="h-6 w-6" strokeWidth={2.75} aria-hidden="true" />
          </button>
        ) : (
          <Tool label={t("Thẻ trước")} icon={ChevronLeft} iconClassName="h-7 w-7" disabled={index === 0 || busy} onClick={() => onBrowse(-1)} />
        )}

        <span className="gg-counter">
          {index + 1}/{total}
        </span>

        {sorting ? (
          <button
            type="button"
            onClick={() => onDecide("known")}
            disabled={busy}
            aria-label={t("Đã biết")}
            title={t("Đã biết")}
            className="gg-tool gg-tool--known gg-tool--decide"
          >
            <Check className="h-6 w-6" strokeWidth={2.75} aria-hidden="true" />
          </button>
        ) : (
          <Tool label={t("Thẻ sau")} icon={ChevronRight} iconClassName="h-7 w-7" disabled={busy} onClick={() => onBrowse(1)} />
        )}
      </div>

      <div className="flex items-center justify-end gap-1 @[520px]:gap-2">
        {sorting ? (
          <Tool label={t("Hoàn tác thẻ vừa phân loại")} title={t("Quay lại")} icon={Undo2} disabled={!canUndo || busy} onClick={onUndo} />
        ) : (
          <Tool
            label={autoplay ? t("Tạm dừng tự chuyển thẻ") : t("Tự động chuyển thẻ")}
            title={autoplay ? t("Tạm dừng") : t("Phát")}
            icon={autoplay ? Pause : Play}
            aria-pressed={autoplay}
            onClick={onToggleAutoplay}
          />
        )}
        <Tool label={t("Xáo trộn thẻ")} icon={Shuffle} aria-pressed={shuffled} onClick={onShuffle} />
        <Tool label={t("Tùy chọn")} icon={Settings} aria-haspopup="dialog" onClick={onOpenOptions} />
      </div>
    </div>
  );
}
