import { useEffect, useState } from "react";
import { Check, Copy, Download, Image as ImageIcon, X } from "lucide-react";
import { renderTranslatedImage } from "../../utils/imageTranslation";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const toolClass = "gg-tool h-10 gap-2 px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40";

// Ảnh cao nhất bằng phần modal còn lại sau thanh công cụ; giữ khớp với PICTURE_MAX_HEIGHT_CSS
const PICTURE_MAX_HEIGHT = "max-h-[calc(92vh-23rem)]";
const PICTURE_MAX_HEIGHT_CSS = "(92vh - 23rem)";
// Chú thích "Bản gốc" / "Bản dịch" phía trên mỗi ảnh khi đặt cạnh nhau (chữ 16px + khe 8px)
const CAPTION_ROOM = "24px";

/** Vẽ bản dịch lên ảnh mỗi khi có kết quả mới; `url` trỏ tới ảnh đã vẽ. */
function useTranslatedPicture(image, data) {
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (!data?.blocks?.length) return undefined;
    let cancelled = false;
    let url = "";
    // Nhường một nhịp để màn hình chờ kịp hiện trước khi vẽ
    const timer = setTimeout(() => {
      try {
        const canvas = renderTranslatedImage(image.canvas, data.blocks, data.targetLang);
        canvas.toBlob(
          (blob) => {
            if (cancelled) return;
            if (blob) url = URL.createObjectURL(blob);
            setDone({ data, url });
          },
          image.outputType,
          0.92
        );
      } catch (error) {
        console.error("Vẽ bản dịch lên ảnh thất bại:", error);
        setDone({ data, url: "" });
      }
    }, 30);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [image, data]);

  const current = data && done?.data === data ? done : null;
  return {
    url: current?.url || "",
    drawing: Boolean(data?.blocks?.length) && !current,
  };
}

/**
 * Một ảnh trong khung viền mảnh. Ảnh gốc và ảnh đã dịch có cùng kích thước nên dùng chung
 * một khung: khi đặt cạnh nhau, hai bên luôn khớp từng điểm để đối chiếu.
 */
function PictureFrame({ src, alt, caption, busy = false }) {
  return (
    <figure className="m-0 flex min-w-0 flex-col items-center gap-2">
      {caption ? (
        <figcaption className="text-xs font-semibold tracking-wide text-gg-muted uppercase">
          {caption}
        </figcaption>
      ) : null}
      <div className="relative w-fit max-w-full overflow-hidden border border-gg-border shadow-sm">
        <img
          src={src}
          alt={alt}
          className={`block min-h-[120px] max-w-full object-contain ${PICTURE_MAX_HEIGHT}`}
        />
        {busy ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/45">
            <p
              role="status"
              className="m-3 flex items-center gap-2 rounded-lg bg-slate-900/85 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <ThematicLoader size="inline" />
              {t("Đang đọc chữ trong ảnh và dịch...")}
            </p>
          </div>
        ) : null}
      </div>
    </figure>
  );
}

function ImageTranslateView({ image, fileName, loading, error, data, targetLang, copied, onCopy, onClose }) {
  const { url, drawing } = useTranslatedPicture(image, data);
  // Gắn với đúng kết quả đang xem: có bản dịch mới thì tự quay về ảnh đã dịch
  const [originalFor, setOriginalFor] = useState(null);

  const busy = loading || drawing;
  const text = String(data?.translatedText || "");
  const showOriginal = Boolean(url) && originalFor === data;
  const pictureRatio = image.canvas.height / Math.max(image.canvas.width, 1);
  const noText = !busy && data?.blocks?.length === 0;
  // Không lấy được vị trí chữ (ảnh quá dày chữ) hoặc không vẽ được: hiện bản dịch dạng chữ
  const textOnly = !busy && Boolean(text) && !url;

  const download = () => {
    const base = fileName.replace(/\.[^.]+$/, "") || "anh";
    const link = document.createElement("a");
    link.href = url;
    link.download = `${base}-${targetLang}.${image.outputType === "image/jpeg" ? "jpg" : "png"}`;
    link.click();
  };

  return (
    <div className="flex min-h-[320px] flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-gg-border bg-gg-panel px-3 py-2 sm:px-6">
        <button
          type="button"
          role="switch"
          aria-checked={showOriginal}
          disabled={!url || busy}
          onClick={() => setOriginalFor(showOriginal ? null : data)}
          className="inline-flex h-10 items-center gap-2.5 text-sm font-semibold text-gg-text disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span
            className={`relative h-5 w-9 shrink-0 rounded-full transition ${showOriginal ? "bg-gg-accent" : "bg-gg-border"}`}
          >
            <span
              className={`gg-keep-white absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${showOriginal ? "left-[18px]" : "left-0.5"}`}
            />
          </span>
          {t("Hiện bản gốc")}
        </button>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => onCopy(text)}
            disabled={busy || !text}
            className={toolClass}
            title={t("Sao chép văn bản")}
          >
            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
            <span className="max-sm:sr-only">{t("Sao chép văn bản")}</span>
          </button>
          <button
            type="button"
            onClick={download}
            disabled={busy || !url}
            className={toolClass}
            title={t("Tải bản dịch xuống")}
          >
            <Download className="h-4 w-4" />
            <span className="max-sm:sr-only">{t("Tải bản dịch xuống")}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="gg-tool h-10 w-10"
            title={t("Đóng ảnh")}
            aria-label={t("Đóng ảnh")}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="gg-bread-board flex min-h-0 flex-1 flex-col overflow-y-auto p-3 sm:p-4">
        <div className="gg-bread gg-loaf-tray @container flex-1">
        <p className="gg-loaf-title mb-2">
          <ImageIcon className="h-4 w-4" />
          {t("Lát bánh hình ảnh")}
        </p>
        {busy ? (
          <div className="gg-loaf-progress mx-auto mb-3 shrink-0" role="progressbar" aria-label={t("Đang đọc chữ trong ảnh và dịch...")}>
            <span />
          </div>
        ) : null}
        {error ? <p className="mb-3 text-center text-sm text-gg-danger-text">{error}</p> : null}
        {noText ? (
          <p className="mb-3 text-center text-sm text-gg-muted">{t("Không tìm thấy chữ nào trong ảnh.")}</p>
        ) : null}
        {/*
          Tắt "Hiện bản gốc": một khung ở giữa chứa ảnh đã dịch. Bật: hai cột đặt cạnh nhau,
          trái là ảnh gốc (ngôn ngữ nguồn), phải là ảnh đã dịch (ngôn ngữ đích), giống Google Dịch.
          Màn hình hẹp thì xếp chồng (gốc ở trên). Khung "result" luôn là cùng một phần tử nên
          gạt công tắc không làm ảnh đã dịch bị tải lại.

          Hàng ảnh luôn cao tối thiểu bằng khi hiện một ảnh (cộng chỗ cho chú thích), ảnh căn giữa
          theo chiều dọc: modal không đổi chiều cao nên công tắc không nhích khỏi con trỏ khi
          chuyển chế độ, kể cả với ảnh ngang (hai cột thấp hơn một khung). 100cqw là bề rộng vùng
          xem (container query).
        */}
        <div
          className={`items-center ${
            showOriginal
              ? "mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4"
              : "flex justify-center"
          }`}
          style={{
            minHeight: `calc(min(${PICTURE_MAX_HEIGHT_CSS}, 100cqw * ${pictureRatio}, ${image.canvas.height}px) + 2px + ${CAPTION_ROOM})`,
          }}
        >
          {showOriginal ? (
            <PictureFrame key="original" src={image.url} alt={t("Ảnh gốc")} caption={t("Bản gốc")} />
          ) : null}
          <PictureFrame
            key="result"
            src={url || image.url}
            alt={url ? t("Ảnh đã dịch") : t("Ảnh gốc")}
            caption={showOriginal ? t("Bản dịch") : ""}
            busy={busy}
          />
        </div>
        {textOnly ? (
          <p className="mx-auto mt-4 max-w-3xl whitespace-pre-wrap text-base leading-relaxed text-gg-text">
            {text}
          </p>
        ) : null}
        </div>
      </div>
    </div>
  );
}

export default ImageTranslateView;
