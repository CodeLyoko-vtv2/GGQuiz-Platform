import { useRef } from "react";
import { ArrowDownToLine, ImagePlus, X } from "lucide-react";
import { IMAGE_ACCEPT } from "../../../utils/importImageFiles";
import { t } from "../../../i18n";

const IMAGE_DRAG_TYPE = "application/x-gg-image";

/**
 * Ảnh nhỏ kéo được, kèm một nút ở góc: trong ô là "Tháo ảnh" (đưa xuống khay), ở khay là xóa hẳn.
 * Bấm vào ảnh để chọn rồi bấm ô khác để chuyển (cho màn cảm ứng). `from` là ô đang giữ ảnh, rỗng ở khay.
 */
export function ImportThumb({ image, from = "", selected, onSelect, onRemove }) {
  const inCell = Boolean(from);
  const ActionIcon = inCell ? ArrowDownToLine : X;
  return (
    <span className="relative inline-block shrink-0">
      <button
        type="button"
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData(IMAGE_DRAG_TYPE, JSON.stringify({ id: image.id, from }));
          event.dataTransfer.effectAllowed = "move";
        }}
        onClick={() => onSelect(image.id, from)}
        aria-pressed={selected}
        title={image.name}
        aria-label={t("Chuyển ảnh {name}", { name: image.name })}
        className={`block h-14 w-14 cursor-grab overflow-hidden rounded-md border-2 bg-gray-100 ${
          selected ? "border-purple-600 ring-2 ring-purple-300" : "border-gray-200"
        }`}
      >
        <img src={image.url} alt={image.name} draggable="false" className="h-full w-full object-cover" />
      </button>
      <button
        type="button"
        onClick={onRemove}
        title={inCell ? t("Tháo ảnh") : undefined}
        aria-label={inCell ? t("Tháo ảnh {name}", { name: image.name }) : t("Xóa ảnh {name}", { name: image.name })}
        className={`absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white ${
          inCell ? "hover:bg-purple-600" : "hover:bg-red-600"
        }`}
      >
        <ActionIcon className="h-3 w-3" />
      </button>
    </span>
  );
}

/**
 * Phần ảnh của một ô trong bảng xem trước: thả ảnh (chuyển chỗ hoặc tải riêng), hoặc bấm để tải lên.
 * `picked` là ảnh đang được chọn để chuyển.
 */
export function ImportImageCell({ cell, image, label, picked, onMove, onFile, onSelect, onDetach }) {
  const inputRef = useRef(null);
  const holdsPicked = Boolean(image) && image.id === picked?.id;

  return (
    <div
      data-image-cell={cell}
      className="mt-1.5"
      onDragOver={(event) => {
        const { types } = event.dataTransfer;
        if (types.includes(IMAGE_DRAG_TYPE) || types.includes("Files")) event.preventDefault();
      }}
      onDrop={(event) => {
        const data = event.dataTransfer.getData(IMAGE_DRAG_TYPE);
        const file = event.dataTransfer.files?.[0];
        if (!data && !file) return;
        event.preventDefault();
        event.stopPropagation(); // không để modal nhận tiếp thành "thêm ảnh"
        if (data) {
          const { id, from } = JSON.parse(data);
          onMove(id, from, cell);
        } else onFile(cell, file);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="hidden"
        onChange={(event) => {
          if (event.target.files?.[0]) onFile(cell, event.target.files[0]);
          event.target.value = "";
        }}
      />
      {image ? (
        <span className="inline-flex items-center gap-1.5">
          <ImportThumb
            image={image}
            from={cell}
            selected={picked?.from === cell}
            onSelect={onSelect}
            onRemove={() => onDetach(cell)}
          />
          {picked && !holdsPicked ? (
            <button type="button" onClick={() => onMove(picked.id, picked.from, cell)} className="text-xs font-semibold text-purple-700 hover:underline">
              {t("Đổi chỗ")}
            </button>
          ) : null}
        </span>
      ) : (
        <button
          type="button"
          onClick={() => (picked ? onMove(picked.id, picked.from, cell) : inputRef.current?.click())}
          aria-label={picked ? t("Chuyển ảnh vào {label}", { label }) : t("Tải ảnh cho {label}", { label })}
          className={`flex h-9 w-14 items-center justify-center rounded-md border border-dashed text-gray-400 transition hover:border-purple-400 hover:text-purple-700 ${
            picked ? "border-purple-400 bg-purple-50" : "border-gray-300"
          }`}
        >
          <ImagePlus className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
