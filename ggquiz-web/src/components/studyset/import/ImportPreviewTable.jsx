import { useState } from "react";
import { ImportImageCell, ImportThumb } from "./ImportImageCell";
import { TERM_SLOT, cellKey } from "../../../domain/importImages";
import { t } from "../../../i18n";

/**
 * Bảng "Xem trước": chữ của từng thẻ, ảnh đã ghép ở đúng ô (chỉ hiện ô ảnh khi đã chọn ảnh),
 * và khay ảnh chưa ghép bên dưới.
 */
function ImportPreviewTable({ rows, columnNames, termName, store, onFile }) {
  const [picked, setPicked] = useState(null); // { id, from } đang chờ bấm ô đích
  const { images, placement } = store;
  const byId = new Map(images.map((image) => [image.id, image]));
  const placed = new Set(Object.values(placement));
  const loose = images.filter((image) => !placed.has(image.id));
  // Ghép lại hay xóa ảnh có thể làm lựa chọn cũ không còn đúng chỗ
  const stillThere = picked && byId.has(picked.id) && (picked.from ? placement[picked.from] === picked.id : !placed.has(picked.id));
  const active = stillThere ? picked : null;

  const select = (id, from) => setPicked(active?.id === id && active.from === from ? null : { id, from });
  const move = (id, from, to) => {
    store.move(id, from, to);
    setPicked(null);
  };

  const imageCell = (row, slot, label) => {
    if (!images.length) return null;
    const cell = cellKey(row, slot);
    return (
      <ImportImageCell
        cell={cell}
        image={byId.get(placement[cell])}
        label={t("{label} thẻ {value}", { label, value: row + 1 })}
        picked={active}
        onMove={move}
        onFile={onFile}
        onSelect={select}
        onDetach={store.detach}
      />
    );
  };

  return (
    <>
      <div className="max-h-[60vh] min-h-48 flex-1 overflow-auto rounded-2xl border border-gray-200">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-bold tracking-wide text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">{termName}</th>
              {columnNames.map((name) => (
                <th key={name} className="px-4 py-3">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columnNames.length + 1} className="px-4 py-8 text-center text-gray-400">
                  {t("Chưa có dữ liệu để xem trước")}
                </td>
              </tr>
            ) : (
              rows.map((card, row) => (
                <tr key={row} className="border-t border-gray-100">
                  <td className="px-4 py-3 align-top font-medium [overflow-wrap:anywhere] text-gray-900">
                    {card.term || "—"}
                    {imageCell(row, TERM_SLOT, t("Thuật ngữ"))}
                  </td>
                  {card.definitions.map((definition, column) => (
                    <td key={column} className="px-4 py-3 align-top [overflow-wrap:anywhere] text-gray-700">
                      {definition || "—"}
                      {imageCell(row, column, columnNames[column])}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {loose.length ? (
        <div data-loose-images className="mt-3 rounded-2xl border border-dashed border-amber-400 p-3">
          <p className="mb-2 text-xs font-semibold text-amber-600">
            {rows.length
              ? t("{count} ảnh chưa gắn vào thẻ nào: kéo vào ô, hoặc bấm chọn rồi bấm ô đích.", { count: loose.length })
              : t("Dán dữ liệu thẻ ở bên trái trước, ảnh sẽ tự gắn vào từng dòng.")}
          </p>
          <div className="flex max-h-40 flex-wrap gap-2.5 overflow-y-auto pt-1.5">
            {loose.map((image) => (
              <ImportThumb
                key={image.id}
                image={image}
                selected={active?.id === image.id}
                onSelect={select}
                onRemove={() => store.remove(image.id)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

export default ImportPreviewTable;
