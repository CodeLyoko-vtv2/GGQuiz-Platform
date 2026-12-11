import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { definitionLabel, languageName } from "../../domain/cardLanguages";
import { parseImportText } from "../../utils/flashcardImport";

const radioLabel = "flex items-center gap-2 text-sm text-gray-700";

/** Dán nhiều thẻ một lượt: một cột thuật ngữ và mỗi ngôn ngữ đích một cột định nghĩa. */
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

  const separator = termSeparator === "comma" ? ", " : "\t";
  const columnNames = targetLanguages.map((code, i) => definitionLabel(code, i, count));
  const sample = [1, 2]
    .map((row) =>
      [`Thuật ngữ ${row}`, ...targetLanguages.map((code, i) => (count > 1 ? `Định nghĩa ${row}.${i + 1}` : `Định nghĩa ${row}`))].join(
        separator
      )
    )
    .join(cardSeparator === "semicolon" ? "; " : "\n");

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">Nhập thẻ ghi nhớ</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            Mỗi dòng: Thuật ngữ rồi tới {count} cột định nghĩa theo đúng thứ tự ngôn ngữ đích
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid min-h-0 flex-1 gap-6 overflow-hidden p-6 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col">
          <label htmlFor="flashcard-import-text" className="mb-2 text-sm font-semibold text-gray-700">
            Dán dữ liệu của bạn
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
            className="min-h-[280px] flex-1 resize-none rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 font-mono text-sm text-gray-900 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
          />

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-xs font-bold tracking-wide text-gray-500 uppercase">
                Giữa các cột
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
                Dấu phẩy
              </label>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-xs font-bold tracking-wide text-gray-500 uppercase">
                Giữa các thẻ
              </legend>
              <label className={`mb-2 ${radioLabel}`}>
                <input
                  type="radio"
                  name="cardSeparator"
                  checked={cardSeparator === "newline"}
                  onChange={() => setCardSeparator("newline")}
                />
                Dòng mới
              </label>
              <label className={radioLabel}>
                <input
                  type="radio"
                  name="cardSeparator"
                  checked={cardSeparator === "semicolon"}
                  onChange={() => setCardSeparator("semicolon")}
                />
                Dấu chấm phẩy
              </label>
            </fieldset>
          </div>
        </div>

        <div className="flex min-h-0 flex-col">
          <p className="mb-2 text-sm font-semibold text-gray-700">
            Xem trước ({preview.length} thẻ)
          </p>
          {incomplete ? (
            <p role="status" className="mb-2 text-xs font-semibold text-amber-600">
              {incomplete} thẻ còn ô trống. Bạn cần điền đủ trước khi lưu học phần.
            </p>
          ) : null}
          <div className="min-h-0 flex-1 overflow-auto rounded-2xl border border-gray-200">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-gray-50 text-xs font-bold tracking-wide text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3">
                    {sourceLanguage ? `Thuật ngữ · ${languageName(sourceLanguage)}` : "Thuật ngữ"}
                  </th>
                  {columnNames.map((name) => (
                    <th key={name} className="px-4 py-3">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.length === 0 ? (
                  <tr>
                    <td colSpan={count + 1} className="px-4 py-8 text-center text-gray-400">
                      Chưa có dữ liệu để xem trước
                    </td>
                  </tr>
                ) : (
                  preview.map((card, index) => (
                    <tr key={`${card.term}-${index}`} className="border-t border-gray-100">
                      <td className="px-4 py-3 align-top font-medium text-gray-900">
                        {card.term || "—"}
                      </td>
                      {card.definitions.map((definition, column) => (
                        <td key={column} className="px-4 py-3 align-top text-gray-700">
                          {definition || "—"}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          Hủy nhập
        </button>
        <button
          type="button"
          disabled={preview.length === 0}
          onClick={() => onImport(preview)}
          className="rounded-xl bg-purple-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Nhập
        </button>
      </div>
    </div>
  );
}

export default ImportCardsModal;
