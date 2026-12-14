import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { t } from "../i18n";

/**
 * Xem ảnh lớn — dùng chung cho Trợ thủ linh thú và trang học phần.
 *
 * Ảnh thường được hiện đúng cỡ thật (thu nhỏ nếu vượt màn hình). Với `upscale`, ảnh nhỏ
 * (ví dụ chỉ còn bản xem trước) được phóng lên vừa khung nhìn thay vì nằm bé xíu giữa màn
 * hình; `note` là dòng giải thích hiện bên dưới ảnh.
 */
function ImageLightbox({ src, alt, onClose, upscale = false, note = "" }) {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  if (!src) return null;

  const stop = (event) => event.stopPropagation();
  const image = upscale ? (
    <img
      src={src}
      alt={alt || ""}
      referrerPolicy="no-referrer"
      onClick={stop}
      onLoad={(event) => {
        const { naturalWidth, naturalHeight } = event.currentTarget;
        setRatio(naturalWidth / Math.max(naturalHeight, 1));
      }}
      className="h-auto rounded-lg object-contain object-center shadow-2xl"
      // Rộng tối đa 480px / 92% khung nhìn, và không cao quá 72% khung nhìn (giữ đúng tỉ lệ ảnh)
      style={{
        width: `min(92vw, 480px, calc(72vh * ${ratio || 1}))`,
        opacity: ratio ? 1 : 0,
      }}
    />
  ) : (
    <img
      src={src}
      alt={alt || ""}
      referrerPolicy="no-referrer"
      onClick={stop}
      className="h-auto max-h-[92vh] w-auto max-w-[min(96vw,1400px)] rounded-lg object-contain object-center shadow-2xl"
      style={{ objectFit: "contain" }}
    />
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t("Xem ảnh lớn")}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/35"
        aria-label={t("Đóng")}
      >
        <X className="h-5 w-5" />
      </button>
      {note ? (
        <div className="flex max-w-full flex-col items-center gap-3">
          {image}
          <p
            onClick={stop}
            className="max-w-sm rounded-lg bg-black/60 px-4 py-2 text-center text-xs leading-relaxed text-white/90"
          >
            {note}
          </p>
        </div>
      ) : (
        image
      )}
    </div>,
    document.body
  );
}

export default ImageLightbox;
