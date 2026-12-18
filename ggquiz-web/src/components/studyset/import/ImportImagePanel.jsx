import { useRef, useState } from "react";
import { ImagePlus, RotateCcw, Unlink } from "lucide-react";
import { TARGET_BOTH, TARGET_DEFINITIONS, TARGET_TERM } from "../../../domain/importImages";
import { IMAGE_ACCEPT, MAX_IMAGE_MB } from "../../../utils/importImageFiles";
import { t } from "../../../i18n";

const radioLabel = "flex items-start gap-2 text-sm text-gray-700";
const legendClass = "text-xs font-bold tracking-wide text-gray-500 uppercase";

/** Khu kéo thả nhiều ảnh và chọn quy tắc ghép của modal "Nhập thẻ vào bộ". */
function ImportImagePanel({ store, onFiles }) {
  const { images, placement, rule, target, adjusted } = store;
  const nothingPlaced = Object.keys(placement).length === 0;
  const [dropping, setDropping] = useState(false);
  const inputRef = useRef(null);

  const targetOptions = [
    { value: TARGET_TERM, label: t("Thuật ngữ") },
    { value: TARGET_DEFINITIONS, label: t("Định nghĩa") },
    { value: TARGET_BOTH, label: t("Cả hai") },
  ];

  return (
    <section aria-label={t("Hình ảnh")} className="mt-4">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        data-import-images
        className="hidden"
        onChange={(event) => {
          onFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {/* Việc thả tệp do cả modal nhận; ở đây chỉ đổi màu để báo chỗ thả */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => event.dataTransfer.types.includes("Files") && setDropping(true)}
        onDragLeave={() => setDropping(false)}
        onDrop={() => setDropping(false)}
        className={`flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition hover:border-purple-400 hover:bg-purple-50 ${
          dropping ? "border-purple-500 bg-purple-50" : "border-gray-300 bg-gray-50"
        }`}
      >
        <ImagePlus className="h-6 w-6 text-purple-600" />
        <span className="text-sm font-bold text-gray-800">{t("Kéo thả hoặc chọn nhiều ảnh từ máy")}</span>
        <span className="text-xs text-gray-500">
          {t("PNG, JPG, JPEG, WEBP, GIF · Hỗ trợ ảnh dung lượng lớn (tối đa {size}MB/ảnh)", { size: MAX_IMAGE_MB })}
        </span>
      </button>

      {images.length ? (
        <div className="mt-3 space-y-3">
          <fieldset>
            <legend className={`mb-2 ${legendClass}`}>{t("Quy tắc ghép ảnh")}</legend>
            <label className={`mb-2 ${radioLabel}`}>
              <input
                type="radio"
                name="imageRule"
                className="mt-1"
                checked={rule === "order"}
                onChange={() => store.setRule("order")}
              />
              <span>{t("Ghép theo thứ tự tên tệp (1, 2, 3… hoặc A–Z)")}</span>
            </label>
            <label className={radioLabel}>
              <input
                type="radio"
                name="imageRule"
                className="mt-1"
                checked={rule === "name"}
                onChange={() => store.setRule("name")}
              />
              <span>{t("Khớp tự động theo tên tệp (trùng hoặc chứa thuật ngữ, định nghĩa)")}</span>
            </label>
          </fieldset>

          {rule === "order" ? (
            <div role="group" aria-label={t("Gắn ảnh vào cột")} className="flex flex-wrap items-center gap-1.5">
              <span className={`mr-1 ${legendClass}`}>{t("Gắn ảnh vào cột")}</span>
              {targetOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  data-sfx
                  data-image-target={option.value}
                  onClick={() => store.setTarget(option.value)}
                  aria-pressed={target === option.value}
                  className="gg-tool px-2.5 py-1.5 text-xs font-semibold"
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="text-gray-500">{t("{count} ảnh đã chọn", { count: images.length })}</span>
            {adjusted ? (
              <button type="button" onClick={store.rearrange} className="inline-flex items-center gap-1 text-purple-700 hover:underline">
                <RotateCcw className="h-3.5 w-3.5" />
                {t("Ghép lại tự động")}
              </button>
            ) : null}
            <button
              type="button"
              onClick={store.detachAll}
              disabled={nothingPlaced}
              className="inline-flex items-center gap-1 text-purple-700 hover:underline disabled:no-underline disabled:opacity-40"
            >
              <Unlink className="h-3.5 w-3.5" />
              {t("Tháo hết ảnh")}
            </button>
            <button type="button" onClick={store.clear} className="text-red-500 hover:underline">
              {t("Bỏ hết ảnh")}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default ImportImagePanel;
