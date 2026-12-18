import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { placeDropdown } from "../utils/dropdownPlacement";
import { t } from "../i18n";

const MENU_MAX_HEIGHT = 420;
const MENU_MIN_HEIGHT = 160;

/**
 * Dropdown thay cho <select> mặc định của trình duyệt, cùng kiểu với menu chế độ xem
 * của Thời khóa biểu và bộ lọc "Hiển thị". options: [{ id, label }].
 */
function SelectDropdown({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
  buttonClassName = "rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base",
  align = "left",
  // Chữ mờ hiện khi giá trị hiện tại không thuộc danh sách (chưa chọn gì)
  placeholder = "",
}) {
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState({ up: false, height: MENU_MAX_HEIGHT });
  const current = options.find((item) => item.id === value);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    // Đưa focus vào mục đang chọn để dùng được bàn phím ngay
    const selected = listRef.current?.querySelector('[aria-selected="true"]');
    (selected || listRef.current?.querySelector('[role="option"]'))?.focus();
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const openMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const needed = Math.min(MENU_MAX_HEIGHT, options.length * 40 + 10);
      setPlacement(placeDropdown(rect, { viewportHeight: window.innerHeight, needed, minHeight: MENU_MIN_HEIGHT }));
    }
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onMenuKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const items = Array.from(listRef.current?.querySelectorAll('[role="option"]') || []);
    const index = items.indexOf(document.activeElement);
    let next = null;
    if (event.key === "ArrowDown") next = items[Math.min(items.length - 1, index + 1)];
    else if (event.key === "ArrowUp") next = items[Math.max(0, index - 1)];
    else if (event.key === "Home") next = items[0];
    else if (event.key === "End") next = items[items.length - 1];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          openMenu();
        }}
        className={`inline-flex w-full items-center justify-between gap-2 text-left font-semibold text-gray-700 outline-none transition hover:border-gray-300 hover:bg-white focus-visible:border-purple-500 focus-visible:ring-2 focus-visible:ring-purple-200 dark:text-white dark:hover:border-gg-accent ${buttonClassName}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${current?.label || t("chưa chọn")}`}
      >
        {current ? (
          <span className="min-w-0 truncate">{current.label}</span>
        ) : (
          <span className="min-w-0 truncate font-normal text-gg-muted">{placeholder}</span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <ul
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel}
          onKeyDown={onMenuKeyDown}
          style={{ maxHeight: placement.height }}
          className={`absolute z-30 w-max min-w-full gg-menu overflow-y-auto py-1 ${
            align === "right" ? "right-0" : "left-0"
          } ${placement.up ? "bottom-full mb-1" : "top-full mt-1"}`}
        >
          {options.map((item) => {
            const active = item.id === value;
            return (
              <li key={item.id} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    close();
                    if (!active) onChange(item.id);
                  }}
                  className={`flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm outline-none transition ${
                    active
                      ? "bg-purple-50 font-semibold text-purple-800 dark:bg-white/10 dark:text-white"
                      : "text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-100 dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                  }`}
                >
                  {item.label}
                  {active ? <Check className="h-4 w-4 shrink-0" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export default SelectDropdown;
