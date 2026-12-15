import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize, Minimize, Minus, Plus, Volume2, VolumeX } from "lucide-react";
import { mediaUrl } from "../../api/client";
import { ZOOM_MAX, ZOOM_MIN } from "../../hooks/useBookReader";
import usePdfDocument from "../../hooks/usePdfDocument";
import { openPages } from "../../utils/lessonPageMatcher";
import { isPageFlipSoundOn, preparePageFlipSound, setPageFlipSoundOn } from "../../utils/pageFlipSound";
import FlipBook from "./FlipBook";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const ZOOM_STEP = 0.25;
const GUTTER = 32;

const isTyping = (target) => /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName) || target?.isContentEditable;

/** Cỡ trang vừa khung ở mức 100%. Mở đôi khi mỗi nửa vẫn đủ to so với xem một trang. */
function fitPage(stage, ratio) {
  const width = Math.max(0, stage.width - GUTTER);
  const height = Math.max(0, stage.height - GUTTER);
  const single = Math.min(width, height * ratio);
  const half = Math.min(width / 2, height * ratio);
  const spread = half >= Math.max(300, single * 0.7);
  return { spread, width: spread ? half : single };
}

// Đo khung đọc; đang kéo giãn cửa sổ thì chờ dừng tay mới đo lại, tránh dựng sách liên tục
function useStageSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    let timer = 0;
    let measured = false;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      clearTimeout(timer);
      timer = setTimeout(
        () => setSize({ width: Math.floor(width), height: Math.floor(height) }),
        measured ? 150 : 0
      );
      measured = true;
    });
    observer.observe(ref.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return [ref, size];
}

/**
 * Ô số trang. Đang mở đôi thì ghi cả hai trang ("4 - 5"); gõ một số bất kỳ thì sách mở tới đúng cặp chứa nó.
 */
function PageJump({ page, open, numPages, onPageChange }) {
  // null: không đang sửa, ô hiện (các) trang đang mở; "": người dùng vừa xóa hết để gõ số mới
  const [draft, setDraft] = useState(null);
  const shown = draft ?? open.join(" - ");
  const commit = () => {
    if (draft && Number(draft) !== page) onPageChange(Number(draft));
    setDraft(null);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // Enter rời ô nhập, onBlur chuyển trang
        event.currentTarget.elements.page.blur();
      }}
      className="flex items-center gap-1.5 text-sm font-semibold"
    >
      <label htmlFor="book-page">{t("Trang")}</label>
      <input
        id="book-page"
        name="page"
        inputMode="numeric"
        value={shown}
        onFocus={(event) => {
          const input = event.target;
          setDraft(String(page));
          requestAnimationFrame(() => input.select());
        }}
        onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
        onBlur={commit}
        style={{ width: `${Math.max(4, shown.length + 2)}ch` }}
        className="box-content border border-gg-border px-1.5 py-1 text-center text-sm outline-none focus:border-gg-accent"
      />
      <span className="text-gg-muted tabular-nums">/ {numPages || "…"}</span>
    </form>
  );
}

/** Phải dài hơn khoảng giãn cách tối thiểu giữa hai lần báo của máy chủ (2 giây). */
const READ_AFTER_MS = 2500;

/**
 * `onLastPageChange(page)` báo trang xa nhất đang mở; `onRead(pages, numPages)` báo các trang đã đọc.
 * Sách PDF lật trang ở giữa, thanh công cụ ở dưới: lật, nhảy trang, phóng to, âm thanh, toàn màn hình.
 * `overlay(pages)` trả về phần nổi trên sách cho các trang đang mở (nút xem lời giải).
 */
function BookPdfViewer({ pdfUrl, page, numPages, zoom, onLoad, onPageChange, onZoomChange, overlay, onLastPageChange, onRead }) {
  const shellRef = useRef(null);
  const bookRef = useRef(null);
  const [frameRef, stage] = useStageSize();
  const [fullscreen, setFullscreen] = useState(false);
  const [sound, setSound] = useState(isPageFlipSoundOn);
  const file = useMemo(() => mediaUrl(pdfUrl), [pdfUrl]);
  const { pdf, ratio, error } = usePdfDocument(file);

  const fit = fitPage(stage, ratio);
  const pageWidth = Math.max(160, Math.floor(fit.width * zoom));
  // Sách vừa khung thì không cho cuộn: bìa đóng được dời vào giữa nên nửa trống của khung lòi ra ngoài
  const scrollable = pageWidth > fit.width;
  const total = pdf?.numPages || numPages;
  const current = total ? Math.min(page, total) : page;
  const open = openPages(current, { spread: fit.spread, numPages: total });

  const lastOpen = open[open.length - 1];

  // Trang mở đủ lâu mới tính là đã đọc; lật lướt qua thì không
  const openKey = open.join(",");
  useEffect(() => {
    if (!pdf || !openKey || !onRead) return undefined;
    const timer = window.setTimeout(() => {
      if (!document.hidden) onRead(openKey.split(",").map(Number), pdf.numPages);
    }, READ_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [openKey, pdf, onRead]);

  useEffect(() => preparePageFlipSound(), []);

  useEffect(() => {
    onLastPageChange?.(lastOpen);
  }, [lastOpen, onLastPageChange]);

  useEffect(() => {
    if (pdf) onLoad(pdf.numPages);
  }, [pdf, onLoad]);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    const handleKey = (event) => {
      if (isTyping(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft") bookRef.current?.prev();
      if (event.key === "ArrowRight") bookRef.current?.next();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else shellRef.current?.requestFullscreen?.().catch(() => {});
  };

  const toggleSound = () => {
    setPageFlipSoundOn(!sound);
    setSound(!sound);
  };

  return (
    <div ref={shellRef} className="flex h-full min-h-0 flex-col bg-gg-bg text-gg-text">
      <div ref={frameRef} className="relative min-h-0 flex-1">
        <div className={`absolute inset-0 ${scrollable ? "overflow-auto" : "overflow-clip"}`}>
          <div className="flex min-h-full w-max min-w-full items-center justify-center p-4">
            {error ? (
              <div className="text-center text-sm">
                <p className="font-semibold text-rose-600">{t("Không mở được tệp PDF của sách này.")}</p>
                <a href={file} target="_blank" rel="noreferrer" className="gg-btn mt-3 px-3 py-2 text-sm">
                  {t("Mở tệp trực tiếp")}
                </a>
              </div>
            ) : pdf && stage.width ? (
              <FlipBook
                ref={bookRef}
                pdf={pdf}
                page={current}
                pageWidth={pageWidth}
                pageHeight={Math.round(pageWidth / ratio)}
                spread={fit.spread}
                onPageChange={onPageChange}
              />
            ) : (
              <ThematicLoader label={t("Đang tải sách...")} />
            )}
          </div>
        </div>
        {/* Đặt giữa đáy sách: các góc trang để trống cho thao tác lật */}
        {overlay ? <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2">{overlay(open)}</div> : null}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-gg-border bg-gg-panel px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => bookRef.current?.prev()}
            disabled={!pdf || open[0] <= 1}
            className="gg-btn p-2 disabled:opacity-40"
            aria-label={t("Trang trước")}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <PageJump page={current} open={open} numPages={total} onPageChange={onPageChange} />
          <button
            type="button"
            onClick={() => bookRef.current?.next()}
            disabled={!pdf || open[open.length - 1] >= total}
            className="gg-btn p-2 disabled:opacity-40"
            aria-label={t("Trang sau")}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onZoomChange(zoom - ZOOM_STEP)}
            disabled={zoom <= ZOOM_MIN}
            className="gg-btn p-2 disabled:opacity-40"
            aria-label={t("Thu nhỏ")}
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(1)}
            className="w-14 text-center text-sm font-semibold tabular-nums"
            title={t("Về vừa khung")}
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(zoom + ZOOM_STEP)}
            disabled={zoom >= ZOOM_MAX}
            className="gg-btn p-2 disabled:opacity-40"
            aria-label={t("Phóng to")}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className="gg-btn p-2"
            aria-pressed={sound}
            aria-label={t("Âm thanh lật sách")}
            title={sound ? t("Tắt âm thanh lật sách") : t("Bật âm thanh lật sách")}
          >
            {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="gg-btn p-2"
            aria-label={fullscreen ? t("Thoát toàn màn hình") : t("Toàn màn hình")}
            title={fullscreen ? t("Thoát toàn màn hình") : t("Toàn màn hình")}
          >
            {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export default BookPdfViewer;
