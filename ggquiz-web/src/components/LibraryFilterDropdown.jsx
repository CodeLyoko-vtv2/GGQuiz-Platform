import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { LIBRARY_FILTERS } from "../domain/listFilters";
import { t } from "../i18n";

// Danh sách các lựa chọn nằm ở domain/listFilters.js; giữ lối nhập cũ cho các trang đang dùng
export { LIBRARY_FILTERS, RECENT_FILTER } from "../domain/listFilters";

/**
 * Dropdown đồng bộ UI với trang Thẻ ghi nhớ (bo góc, shadow, danh sách).
 * Dùng cho bộ lọc / sắp xếp trên toàn nền tảng.
 */
function LibraryFilterDropdown({
  value,
  onChange,
  options = LIBRARY_FILTERS,
  prefix = t("Hiển thị:"),
  defaultLabel,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const activeLabel =
    options.find((f) => f.key === value)?.label ||
    defaultLabel ||
    options[0]?.label ||
    "";

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
      >
        {prefix ? <span className="text-slate-500">{prefix}</span> : null}
        <span className="font-semibold text-slate-900">{activeLabel}</span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open ? (
        // Danh sách dài (khối lớp, chứng chỉ) cuộn trong menu thay vì tràn khỏi cửa sổ
        <ul className="gg-menu absolute left-0 z-20 mt-1.5 max-h-[min(20rem,60vh)] min-w-[11rem] overflow-x-hidden overflow-y-auto py-1">
          {options.map((f) => (
            <li key={f.key}>
              <button
                type="button"
                onClick={() => {
                  onChange?.(f.key);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer px-4 py-2.5 text-left text-sm transition ${
                  value === f.key
                    ? "bg-purple-50 font-semibold text-purple-800"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {f.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export default LibraryFilterDropdown;
