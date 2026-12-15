// Ô tìm kiếm trong một trang danh sách: báo ra sau khi ngừng gõ 250ms, có nút "×" xóa ngay
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { t } from "../../i18n";

const DELAY_MS = 250;

/** `onSearch(chuỗi đã gọt khoảng trắng)`. */
function LocalSearch({ onSearch, placeholder, className = "" }) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (value) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(value.trim()), DELAY_MS);
  };

  const clear = () => {
    clearTimeout(timer.current);
    setText("");
    onSearch("");
    inputRef.current?.focus();
  };

  return (
    <div className={`relative w-full sm:w-[28rem] sm:max-w-full ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gg-muted" />
      <input
        ref={inputRef}
        value={text}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && text && clear()}
        placeholder={placeholder}
        aria-label={placeholder}
        inputMode="search"
        className="w-full border border-gg-border bg-gg-input py-2.5 pr-10 pl-10 text-sm text-gg-text outline-none placeholder:text-gg-muted focus:border-gg-accent"
      />
      {text ? (
        <button
          type="button"
          onClick={clear}
          aria-label={t("Xóa tìm kiếm")}
          className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center text-gg-muted hover:text-gg-text"
        >
          <X className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}

export default LocalSearch;
