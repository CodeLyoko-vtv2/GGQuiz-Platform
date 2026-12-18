import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import toast from "react-hot-toast";
import ImageLightbox from "../ImageLightbox";
import { EVIDENCE_TYPES, MAX_EVIDENCE, MAX_EVIDENCE_MB } from "../../domain/support";
import { t } from "../../i18n";

/**
 * Ảnh minh chứng: chọn tệp, kéo thả hoặc dán (Ctrl+V), có xem trước.
 * `value` là [{ id, file, url }]; địa chỉ blob được nhả khi gỡ ảnh hoặc đóng biểu mẫu.
 */
function EvidencePicker({ value, onChange }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const itemsRef = useRef(value);
  itemsRef.current = value;

  const add = (list) => {
    const files = [...list].filter((file) => EVIDENCE_TYPES.includes(file.type));
    if (files.length < list.length) toast.error(t("Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF."), { id: "evidence" });
    const small = files.filter((file) => file.size <= MAX_EVIDENCE_MB * 1024 * 1024);
    if (small.length < files.length) toast.error(t("Mỗi ảnh tối đa {max}MB.", { max: MAX_EVIDENCE_MB }), { id: "evidence" });
    const room = MAX_EVIDENCE - itemsRef.current.length;
    if (small.length > room) toast.error(t("Chỉ đính kèm được tối đa {max} ảnh.", { max: MAX_EVIDENCE }), { id: "evidence" });
    const added = small.slice(0, Math.max(0, room)).map((file) => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      url: URL.createObjectURL(file),
    }));
    if (!added.length) return;
    itemsRef.current = [...itemsRef.current, ...added];
    onChange(itemsRef.current);
  };

  // Dán ở bất cứ đâu trong hộp thoại đều nhận; dán chữ thì để nguyên cho ô đang gõ
  const addRef = useRef(add);
  addRef.current = add;
  useEffect(() => {
    const onPaste = (event) => {
      const files = [...(event.clipboardData?.items || [])]
        .filter((item) => item.kind === "file")
        .map((item) => item.getAsFile())
        .filter(Boolean);
      if (!files.length) return;
      event.preventDefault();
      addRef.current(files);
    };
    document.addEventListener("paste", onPaste);
    return () => {
      document.removeEventListener("paste", onPaste);
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  const remove = (id) => {
    const gone = value.find((item) => item.id === id);
    if (gone) URL.revokeObjectURL(gone.url);
    onChange(value.filter((item) => item.id !== id));
  };

  return (
    <div>
      <p className="text-sm font-bold text-gg-text">{t("Ảnh minh chứng")}</p>
      <div
        className="mt-1.5 border border-dashed border-gg-border p-3"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          add(event.dataTransfer.files);
        }}
      >
        <div className="flex flex-wrap gap-2">
          {value.map((item, index) => (
            <div key={item.id} className="relative h-20 w-20 border border-gg-border">
              <button type="button" onClick={() => setPreview(item)} className="block h-full w-full cursor-zoom-in">
                <img src={item.url} alt={t("Ảnh minh chứng {number}", { number: index + 1 })} className="h-full w-full object-cover" />
              </button>
              <button
                type="button"
                onClick={() => remove(item.id)}
                aria-label={t("Gỡ ảnh {number}", { number: index + 1 })}
                className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-gg-accent text-gg-on-accent"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {value.length < MAX_EVIDENCE ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="gg-tool h-20 w-20 flex-col gap-1 text-[11px] font-semibold"
            >
              <ImagePlus className="h-5 w-5" />
              {t("Thêm ảnh")}
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-gg-muted">
          {t("Kéo thả, chọn tệp hoặc dán bằng Ctrl+V · tối đa {count} ảnh, mỗi ảnh {max}MB", {
            count: MAX_EVIDENCE,
            max: MAX_EVIDENCE_MB,
          })}
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={EVIDENCE_TYPES.join(",")}
          className="hidden"
          onChange={(event) => {
            add(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
      {preview ? <ImageLightbox src={preview.url} alt={t("Ảnh minh chứng")} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}

export default EvidencePicker;
