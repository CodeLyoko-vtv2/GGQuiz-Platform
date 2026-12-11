import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

/** Menu chọn chế độ xem lịch, cùng kiểu với menu "..." của học phần. */
function ViewDropdown({ options, value, onChange }) {
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const current = options.find((item) => item.id === value);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex min-w-28 items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-white dark:text-white dark:hover:border-gg-accent"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Chế độ xem: ${current?.label}`}
      >
        {current?.label}
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-gg-border"
        >
          {options.map((item) => {
            const active = item.id === value;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setOpen(false);
                  onChange(item.id);
                }}
                className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm transition ${
                  active
                    ? "bg-blue-50 font-semibold text-blue-700 dark:bg-white/10 dark:text-white"
                    : "text-slate-700 hover:bg-slate-50 dark:hover:bg-white/10"
                }`}
              >
                {item.label}
                {active ? <Check className="h-4 w-4" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export default ViewDropdown;
