import { useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { ALL_LANGUAGES, getLanguageLabel } from "../../data/languages";
import useClickOutside from "../../hooks/useClickOutside";

function filterLanguages(query) {
  const q = query.trim().toLowerCase();
  if (!q) return ALL_LANGUAGES;
  return ALL_LANGUAGES.filter(
    (lang) => lang.name.toLowerCase().includes(q) || lang.code.toLowerCase().includes(q)
  );
}

// Ô hẹp (điện thoại, hai phía xếp ngang trên màn hình vừa) thì dùng tên ngắn để còn phân biệt được
const NARROW = "sm:hidden lg:inline xl:hidden";
const WIDE = "hidden sm:inline lg:hidden xl:inline";

function SlotText({ short, full }) {
  return (
    <span className="truncate">
      <span className={NARROW}>{short}</span>
      <span className={WIDE}>{full}</span>
    </span>
  );
}

/**
 * Ba ô ngôn ngữ nhanh của một phía Từ điển. Ô trống hoặc nút mũi tên mở danh sách đầy đủ để gán
 * ngôn ngữ cho đúng ô đó. `children` đứng trước các ô (nút "Phát hiện ngôn ngữ").
 */
function LanguageSlots({ side, slots, active, onSelect, onAssign, align = "left", children }) {
  const [openSlot, setOpenSlot] = useState(null);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);
  const close = () => setOpenSlot(null);
  const toggleList = (index) => {
    setQuery("");
    setOpenSlot((current) => (current === index ? null : index));
  };

  useClickOutside(rootRef, close, { enabled: openSlot !== null });

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={`Ngôn ngữ ${side}`}
      className="relative flex min-w-0 flex-1 items-center gap-1"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || openSlot === null) return;
        // Chỉ đóng danh sách, không đóng cả cửa sổ Từ điển
        event.stopPropagation();
        close();
      }}
    >
      {children}

      <div className="grid min-w-0 flex-1 grid-cols-3 gap-1">
        {slots.map((code, index) => {
          const selected = active === index;
          const name = code ? getLanguageLabel(code) : "";
          return (
            <div
              key={index}
              className={`flex min-w-0 items-center rounded-full border text-sm font-semibold transition ${
                selected
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : code
                    ? "border-gray-200 text-gray-700 hover:bg-gray-50"
                    : "border-dashed border-gray-300 text-gray-400 hover:bg-gray-50"
              }`}
            >
              <button
                type="button"
                onClick={() => (code ? onSelect(index) : toggleList(index))}
                aria-pressed={selected}
                aria-expanded={code ? undefined : openSlot === index}
                aria-label={`Ô ${index + 1} ${side}: ${name || "chọn ngôn ngữ"}`}
                title={name || `Chọn ngôn ngữ ${side} cho ô ${index + 1}`}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1 py-1.5 ${code ? "pl-2.5" : "px-1"}`}
              >
                {code ? (
                  <SlotText short={name.replace(/^Tiếng /, "")} full={name} />
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <SlotText short="Chọn" full="Chọn ngôn ngữ" />
                  </>
                )}
              </button>
              {/* Ô trống chỉ cần một nút: bấm cả ô là mở danh sách */}
              {code ? (
                <button
                  type="button"
                  onClick={() => toggleList(index)}
                  aria-label={`Đổi ngôn ngữ ô ${index + 1} ${side}`}
                  aria-expanded={openSlot === index}
                  className="mr-0.5 inline-flex h-7 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
                >
                  <ChevronDown className={`h-3.5 w-3.5 transition ${openSlot === index ? "rotate-180" : ""}`} />
                </button>
              ) : null}
            </div>
          );
        })}
      </div>

      {openSlot !== null ? (
        <div
          className={`absolute top-full z-30 mt-2 w-72 max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="border-b border-gray-100 p-2">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Chọn ngôn ngữ cho ô ${openSlot + 1}...`}
              aria-label={`Tìm ngôn ngữ cho ô ${openSlot + 1}`}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm outline-none focus:border-blue-400 focus:bg-white"
              autoFocus
            />
          </div>
          <ul className="max-h-64 overflow-y-auto py-1">
            {filterLanguages(query).map((lang) => {
              const current = slots[openSlot] === lang.code;
              const other = slots.indexOf(lang.code);
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    onClick={() => {
                      onAssign(openSlot, lang.code);
                      close();
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-blue-50 ${
                      current ? "bg-blue-50 font-semibold text-blue-700" : "text-gray-700"
                    }`}
                  >
                    {lang.name}
                    {current ? <Check className="h-4 w-4" /> : null}
                    {!current && other >= 0 ? (
                      <span className="text-xs text-gray-400">Đang ở ô {other + 1}</span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export default LanguageSlots;
