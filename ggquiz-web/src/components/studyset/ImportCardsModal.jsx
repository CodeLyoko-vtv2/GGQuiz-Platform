import { useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import ImportImagePanel from "./import/ImportImagePanel";
import ImportPreviewTable from "./import/ImportPreviewTable";
import ThematicLoader from "../common/ThematicLoader";
import useImportImages from "../../hooks/useImportImages";
import { uploadCardImages } from "../../api/cardImageApi";
import { getApiErrorMessage } from "../../api/client";
import { definitionLabel, languageName } from "../../domain/cardLanguages";
import { TERM_SLOT, cellKey } from "../../domain/importImages";
import { parseImportText } from "../../utils/flashcardImport";
import { MAX_IMAGE_MB } from "../../utils/importImageFiles";
import { t } from "../../i18n";

const radioLabel = "flex items-center gap-2 text-sm text-gray-700";

function reportRejected({ wrongType, tooLarge }) {
  const names = (files) => files.map((file) => file.name).join(", ");
  if (wrongType.length) toast.error(t("Không phải ảnh PNG, JPG, WEBP hay GIF: {names}", { names: names(wrongType) }));
  if (tooLarge.length) toast.error(t("Ảnh quá {size}MB: {names}", { size: MAX_IMAGE_MB, names: names(tooLarge) }));
}

function uploadErrorMessage(error) {
  // 404 không kèm thông báo nghĩa là máy chủ còn chạy mã cũ
  if (error.response?.status === 404 && !error.response.data?.message) {
    return t("Máy chủ chưa có tính năng này. Hãy khởi động lại backend rồi thử lại.");
  }
  return getApiErrorMessage(error);
}

/**
 * Dán nhiều thẻ một lượt: một cột thuật ngữ và mỗi ngôn ngữ đích một cột định nghĩa,
 * kèm nhiều ảnh tải từ máy được ghép vào từng ô. Ảnh chỉ tải lên máy chủ khi bấm "Nhập".
 */
function ImportCardsModal({ onClose, onImport, sourceLanguage, targetLanguages }) {
  const [text, setText] = useState("");
  const [termSeparator, setTermSeparator] = useState("tab");
  const [cardSeparator, setCardSeparator] = useState("newline");
  const count = targetLanguages.length;

  const preview = useMemo(
    () => parseImportText(text, termSeparator, cardSeparator, count),
    [text, termSeparator, cardSeparator, count]
  );
  const incomplete = preview.filter((card) => !card.term || !card.definitions.every(Boolean)).length;

  const store = useImportImages(preview, count);
  const [progress, setProgress] = useState(null); // { done, total } khi đang tải ảnh
  const uploadedRef = useRef(new Map());
  const placedIds = new Set(Object.values(store.placement));
  const loose = store.images.length - placedIds.size;

  const addFiles = (files) => reportRejected(store.addFiles(files));
  const addToCell = (cell, file) => reportRejected(store.addToCell(cell, file));

  const submit = async () => {
    if (progress) return;
    const items = store.images.filter((image) => placedIds.has(image.id));
    try {
      if (items.length) {
        setProgress({ done: 0, total: items.length });
        await uploadCardImages(items, uploadedRef.current, (done, total) => setProgress({ done, total }));
      }
    } catch (error) {
      setProgress(null);
      toast.error(uploadErrorMessage(error), { duration: 8000 });
      return;
    }
    const urlAt = (row, slot) => uploadedRef.current.get(store.placement[cellKey(row, slot)]) || "";
    onImport(
      preview.map((card, row) => ({
        ...card,
        termImage: urlAt(row, TERM_SLOT) || null,
        definitionImages: card.definitions.map((_, column) => urlAt(row, column)),
      }))
    );
  };

  const separator = termSeparator === "comma" ? ", " : "\t";
  const columnNames = targetLanguages.map((code, i) => definitionLabel(code, i, count));
  const sample = [1, 2]
    .map((row) =>
      [t("Thuật ngữ {row}", { row }), ...targetLanguages.map((code, i) => (count > 1 ? t("Định nghĩa {row}.{value}", { row, value: i + 1 }) : t("Định nghĩa {row}", { row })))].join(
        separator
      )
    )
    .join(cardSeparator === "semicolon" ? "; " : "\n");

  return (
    <div
      className="flex min-h-[calc(100vh-8rem)] flex-col rounded-2xl border border-gray-200 bg-white shadow-sm"
      // Thả ảnh ở đâu trong modal cũng được nhận, và trình duyệt không mở tệp đó thay trang
      onDragOver={(event) => event.dataTransfer.types.includes("Files") && event.preventDefault()}
      onDrop={(event) => {
        if (!event.dataTransfer.files?.length) return;
        event.preventDefault();
        if (!progress) addFiles(event.dataTransfer.files);
      }}
    >
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">{t("Nhập thẻ vào bộ")}</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            {t("Mỗi dòng: Thuật ngữ rồi tới {count} cột định nghĩa theo đúng thứ tự ngôn ngữ đích", { count })}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={Boolean(progress)}
          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 disabled:opacity-40"
          aria-label={t("Đóng")}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid flex-1 items-start gap-6 p-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col">
          <label htmlFor="flashcard-import-text" className="mb-2 text-sm font-semibold text-gray-700">
            {t("Dán dữ liệu của bạn")}
          </label>
          <textarea
            id="flashcard-import-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              event.preventDefault();
              event.stopPropagation();
              const el = event.currentTarget;
              const start = el.selectionStart ?? text.length;
              const end = el.selectionEnd ?? text.length;
              const next = `${text.slice(0, start)}\t${text.slice(end)}`;
              setText(next);
              const caret = start + 1;
              requestAnimationFrame(() => {
                el.focus();
                el.setSelectionRange(caret, caret);
              });
            }}
            placeholder={sample}
            autoComplete="off"
            name="flashcard-import-text"
            className="min-h-[220px] resize-y rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 font-mono text-sm text-gray-900 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
          />

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-xs font-bold tracking-wide text-gray-500 uppercase">
                {t("Giữa các cột")}
              </legend>
              <label className={`mb-2 ${radioLabel}`}>
                <input
                  type="radio"
                  name="termSeparator"
                  checked={termSeparator === "tab"}
                  onChange={() => setTermSeparator("tab")}
                />
                Tab
              </label>
              <label className={radioLabel}>
                <input
                  type="radio"
                  name="termSeparator"
                  checked={termSeparator === "comma"}
                  onChange={() => setTermSeparator("comma")}
                />
                {t("Dấu phẩy")}
              </label>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-xs font-bold tracking-wide text-gray-500 uppercase">
                {t("Giữa các thẻ")}
              </legend>
              <label className={`mb-2 ${radioLabel}`}>
                <input
                  type="radio"
                  name="cardSeparator"
                  checked={cardSeparator === "newline"}
                  onChange={() => setCardSeparator("newline")}
                />
                {t("Dòng mới")}
              </label>
              <label className={radioLabel}>
                <input
                  type="radio"
                  name="cardSeparator"
                  checked={cardSeparator === "semicolon"}
                  onChange={() => setCardSeparator("semicolon")}
                />
                {t("Dấu chấm phẩy")}
              </label>
            </fieldset>
          </div>

          <ImportImagePanel store={store} onFiles={addFiles} />
        </div>

        <div className="flex min-w-0 flex-col lg:self-stretch">
          <p className="mb-2 text-sm font-semibold text-gray-700">
            {t("Xem trước ({length} thẻ)", { length: preview.length })}
          </p>
          {incomplete ? (
            <p role="status" className="mb-2 text-xs font-semibold text-amber-600">
              {t("{incomplete} thẻ còn ô trống. Bạn cần điền đủ trước khi lưu bộ thẻ.", { incomplete })}
            </p>
          ) : null}
          <ImportPreviewTable
            rows={preview}
            columnNames={columnNames}
            termName={sourceLanguage ? t("Thuật ngữ · {languageName}", { languageName: languageName(sourceLanguage) }) : t("Thuật ngữ")}
            store={store}
            onFile={addToCell}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
        {store.images.length ? (
          <p role="status" className="mr-auto text-xs font-semibold text-gray-500">
            {progress
              ? t("Đang tải ảnh {done}/{total}", progress)
              : [
                  t("{count} ảnh sẽ được tải lên", { count: placedIds.size }),
                  loose ? t("{count} ảnh chưa gắn sẽ bị bỏ qua", { count: loose }) : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
          </p>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          disabled={Boolean(progress)}
          className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          {t("Hủy nhập")}
        </button>
        <button
          type="button"
          disabled={preview.length === 0 || Boolean(progress)}
          onClick={submit}
          className="rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {progress ? <ThematicLoader size="inline" className="mr-2" /> : null}
          {t("Nhập")}
        </button>
      </div>
    </div>
  );
}

export default ImportCardsModal;
