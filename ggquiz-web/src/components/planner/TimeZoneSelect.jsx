import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import useClickOutside from "../../hooks/useClickOutside";
import { placeDropdown } from "../../utils/dropdownPlacement";
import { filterTimeZones, listTimeZones, timeZoneOption } from "../../utils/timeZoneList";
import { intlLocale, t } from "../../i18n";

const LIST_MAX_HEIGHT = 280;
const SEARCH_HEIGHT = 53;
// Bên dưới còn chừng này (ô tìm + khoảng 4 dòng) thì vẫn mở xuống
const COMFORT_HEIGHT = 220;

/** Ô chọn múi giờ có tìm nhanh, tự mở xuống hoặc lên theo chỗ trống trên màn hình. */
function TimeZoneSelect({ value, onChange, now, disabled = false, ariaLabel }) {
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const [isOpen, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  // null: chưa dùng phím hay chuột, con trỏ nằm ở múi đang chọn
  const [cursor, setCursor] = useState(null);
  const [placement, setPlacement] = useState({ up: false, height: LIST_MAX_HEIGHT + SEARCH_HEIGHT });
  const open = isOpen && !disabled;
  const locale = intlLocale();

  // Danh sách vài trăm múi: chỉ dựng khi mở
  const zones = useMemo(() => (open ? listTimeZones(now, locale, value) : []), [open, now, locale, value]);
  const results = useMemo(() => filterTimeZones(zones, query), [zones, query]);
  const selectedIndex = results.findIndex((item) => item.id === value);
  const active = cursor ?? Math.max(0, selectedIndex);
  const optionId = (index) => `${listId}-${index}`;

  const measure = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const next = placeDropdown(rect, {
      viewportHeight: window.innerHeight,
      needed: LIST_MAX_HEIGHT + SEARCH_HEIGHT,
      comfort: COMFORT_HEIGHT,
    });
    setPlacement((current) =>
      current.up === next.up && current.height === next.height ? current : next
    );
  }, []);

  const openList = () => {
    measure();
    setQuery("");
    setCursor(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };

  const choose = (zone) => {
    close();
    if (zone !== value) onChange(zone);
  };

  useClickOutside(rootRef, (event) => (event.type === "keydown" ? close() : setOpen(false)), {
    enabled: open,
  });

  // Cuộn trang hoặc đổi cỡ cửa sổ khi đang mở thì tính lại hướng bung
  useEffect(() => {
    if (!open) return undefined;
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [open, measure]);

  useLayoutEffect(() => {
    if (open) searchRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Mở ra hoặc xóa từ khóa thì đưa múi đang chọn vào giữa danh sách (chỉ cuộn danh sách, không cuộn trang)
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    const item = list.querySelector('[aria-selected="true"]');
    list.scrollTop = item ? item.offsetTop - (list.clientHeight - item.offsetHeight) / 2 : 0;
  }, [open, query]);

  const moveTo = (index) => {
    const next = Math.max(0, Math.min(results.length - 1, index));
    setCursor(next);
    const list = listRef.current;
    const item = list?.children[next];
    if (!item) return;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    const overflow = item.offsetTop + item.offsetHeight - list.clientHeight;
    if (overflow > list.scrollTop) list.scrollTop = overflow;
  };

  const onSearchKeyDown = (event) => {
    // Enter đang chốt chữ của bộ gõ thì không phải chọn múi giờ
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveTo(active + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (results[active]) choose(results[active].id);
    } else if (event.key === "Tab") {
      // Trả focus về nút trước để Tab đi tiếp từ đó
      close();
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          openList();
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${timeZoneOption(value, now).label}`}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-gg-border bg-gg-input px-3 py-2 text-left text-sm text-gg-text outline-none focus-visible:border-gg-accent disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="min-w-0 truncate">{timeZoneOption(value, now).label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-gg-muted transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div
          data-placement={placement.up ? "up" : "down"}
          style={{ maxHeight: placement.height }}
          className={`absolute inset-x-0 z-30 gg-menu flex flex-col ${
            placement.up ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          <div className="relative border-b border-gg-border p-2">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-gg-muted" />
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={results[active] ? optionId(active) : undefined}
              aria-label={t("Tìm múi giờ")}
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setCursor(null);
              }}
              onKeyDown={onSearchKeyDown}
              placeholder={t("Tìm thành phố, quốc gia hoặc GMT+7...")}
              className="w-full rounded-xl border border-gg-border bg-gg-input py-1.5 pr-3 pl-8 text-sm text-gg-text outline-none focus:border-gg-accent"
            />
          </div>

          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            style={{ maxHeight: LIST_MAX_HEIGHT }}
            className="relative min-h-0 overflow-y-auto overscroll-contain py-1"
          >
            {results.map((item, index) => {
              const selected = item.id === value;
              return (
                <li
                  key={item.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={selected}
                  // Giữ focus ở ô tìm khi bấm vào một dòng
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setCursor(index)}
                  onClick={() => choose(item.id)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm break-all ${
                    index === active ? "bg-gg-accent/15" : ""
                  } ${selected ? "font-bold text-gg-accent" : ""}`}
                >
                  {item.label}
                  {selected ? <Check className="h-4 w-4 shrink-0" /> : null}
                </li>
              );
            })}
          </ul>
          {results.length === 0 ? (
            <p className="px-3 pb-3 text-sm text-gg-muted">{t("Không tìm thấy múi giờ phù hợp.")}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default TimeZoneSelect;
