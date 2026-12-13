import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronUp } from "lucide-react";
import { VOICE_LANGUAGES, findVoiceLanguage } from "./voiceLanguages";
import { t } from "../../i18n";

// Bỏ dấu để gõ "han", "nhat" vẫn tìm được
const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();

/** Nút chọn ngôn ngữ thu âm cạnh micro, danh sách mở lên trên. */
function VoiceLangPicker({ value, onChange, onOpen }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState(null);
  const rootRef = useRef(null);
  const popupRef = useRef(null);
  const selectedRef = useRef(null);
  const current = findVoiceLanguage(value);
  const matches = VOICE_LANGUAGES.filter((item) => fold(`${item.name} ${item.code}`).includes(fold(query.trim())));

  useEffect(() => {
    if (!open) return undefined;
    selectedRef.current?.scrollIntoView({ block: "nearest" });
    const onPointerDown = (event) => {
      if (rootRef.current?.contains(event.target) || popupRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const toggle = () => {
    if (!open) {
      // Đặt theo nút bấm và mép phải khung chat
      const button = rootRef.current.getBoundingClientRect();
      const panel = rootRef.current.closest("aside")?.getBoundingClientRect();
      setPlace({
        right: window.innerWidth - (panel?.right ?? button.right) + 12,
        bottom: window.innerHeight - button.top + 6,
        listHeight: Math.max(96, Math.min(240, button.top - 56)),
      });
      setQuery("");
      onOpen?.();
    }
    setOpen(!open);
  };

  const pick = (code) => {
    setOpen(false);
    onChange(code);
  };

  return (
    <div
      ref={rootRef}
      className="shrink-0"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        event.stopPropagation();
        setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={t("Ngôn ngữ thu âm: {name}", { name: current.name })}
        title={t("Ngôn ngữ thu âm: {name}", { name: current.name })}
        className="gg-cut-sm inline-flex h-9 items-center gap-0.5 px-1.5 text-[11px] font-bold text-gray-500 uppercase transition hover:bg-gg-accent/15 hover:text-gg-accent"
      >
        {current.code}
        <ChevronUp className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Đưa ra ngoài body: ô soạn tin vát góc bằng clip-path nên sẽ xén mất danh sách */}
      {open
        ? createPortal(
        <div
          ref={popupRef}
          style={{ right: place.right, bottom: place.bottom }}
          className="gg-menu fixed z-[100] w-56"
        >
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && matches[0]) {
                event.preventDefault();
                pick(matches[0].code);
              }
            }}
            placeholder={t("Tìm ngôn ngữ...")}
            aria-label={t("Tìm ngôn ngữ thu âm")}
            className="w-full border-b border-gg-accent/20 bg-transparent px-3 py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-white"
          />
          <ul
            style={{ maxHeight: place.listHeight }}
            className="overflow-y-auto overscroll-contain py-1"
            role="listbox"
            aria-label={t("Ngôn ngữ thu âm")}
          >
            {matches.map((item) => {
              const selected = item.code === current.code;
              return (
                <li key={item.code} role="option" aria-selected={selected} ref={selected ? selectedRef : null}>
                  <button
                    type="button"
                    onClick={() => pick(item.code)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-sm transition hover:bg-gg-accent/15 ${
                      selected ? "font-semibold text-gg-accent" : "text-gray-700 dark:text-gray-200"
                    }`}
                  >
                    {item.name}
                    {selected ? <Check className="h-4 w-4 shrink-0" /> : null}
                  </button>
                </li>
              );
            })}
            {matches.length === 0 ? (
              <li className="px-3 py-3 text-center text-sm text-gray-400">{t("Không tìm thấy ngôn ngữ")}</li>
            ) : null}
          </ul>
        </div>,
            document.body
          )
        : null}
    </div>
  );
}

export default VoiceLangPicker;
