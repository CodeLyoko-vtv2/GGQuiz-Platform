import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Link2, RefreshCw, Search, Sparkles, Upload, X } from "lucide-react";
import { getApiErrorMessage } from "../api/client";
import { IMAGE_STYLES, aiImageUrl } from "../domain/imageSearch";
import { resolvePastedImage, searchImages } from "../services/imageSearch";
import { msg, t } from "../i18n";
import ThematicLoader from "./common/ThematicLoader";

const STYLE_LABELS = {
  all: msg("Tất cả"),
  illustration: msg("Minh họa - Nghệ thuật"),
  photo: msg("Ảnh thực tế"),
  icon: msg("Biểu tượng"),
};
const STYLE_KEY = "gg_card_image_style";
// Một ảnh mỗi lần vẽ: Pollinations miễn phí giới hạn số yêu cầu theo IP (gọi nhiều ảnh liền nhau thì các ảnh sau
// thành tranh "Free limit reached"); muốn phương án khác thì bấm "Vẽ lại".
const AI_VARIANTS = 1;

function readSavedStyle() {
  try {
    const saved = localStorage.getItem(STYLE_KEY);
    return IMAGE_STYLES.includes(saved) ? saved : "all";
  } catch {
    return "all";
  }
}

/** Ảnh AI đang vẽ: hiện vòng chờ tới khi ảnh tải xong, lỗi thì báo ngay trên ô. */
function AiTile({ url, label, onPick }) {
  const [state, setState] = useState("loading");
  return (
    <button
      type="button"
      onClick={() => state === "ready" && onPick(url)}
      disabled={state !== "ready"}
      className="gg-imgpick__tile"
      data-state={state}
      title={state === "ready" ? t("Chọn ảnh này") : label}
    >
      <img src={url} alt={label} referrerPolicy="no-referrer" onLoad={() => setState("ready")} onError={() => setState("error")} />
      {state === "loading" ? <ThematicLoader size="inline" className="gg-imgpick__wait" label={t("Đang vẽ...")} /> : null}
      {state === "error" ? <span className="gg-imgpick__fail">{t("Chưa vẽ được, thử vẽ lại")}</span> : null}
    </button>
  );
}

/**
 * Chọn ảnh cho một ô của thẻ: tìm trong nhiều kho ảnh miễn phí theo kiểu ảnh, dán link ngoài (kể cả Pinterest),
 * tải ảnh lên, hoặc nhờ AI vẽ minh họa.
 */
function ImageSuggestPanel({ initialQuery = "", onSelect, onClose, onUploadFile }) {
  const [query, setQuery] = useState(initialQuery);
  const [style, setStyle] = useState(readSavedStyle);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTick, setSearchTick] = useState(0);
  const [link, setLink] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [aiSeed, setAiSeed] = useState(0);
  // Ảnh không tải được (link chết, nguồn chặn) bị ẩn khỏi lưới thay vì hiện ô chữ thay thế
  const [broken, setBroken] = useState(() => new Set());
  const scrollRef = useRef(null);
  const fileInputRef = useRef(null);
  const immediateRef = useRef(true);

  useEffect(() => {
    immediateRef.current = true;
    setQuery(initialQuery || "");
    setAiSeed(0);
    setSearchTick((n) => n + 1);
  }, [initialQuery]);

  useEffect(() => {
    const q = String(query || "").trim();
    if (!q) {
      setImages([]);
      setError("");
      setLoading(false);
      return undefined;
    }
    const delay = immediateRef.current ? 120 : 450;
    immediateRef.current = false;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const results = await searchImages(q, { style, signal: controller.signal });
        if (!controller.signal.aborted) setImages(results);
      } catch (err) {
        if (controller.signal.aborted) return;
        setImages([]);
        setError(err?.message || t("Không tìm được ảnh gợi ý"));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, style, searchTick]);

  const pickStyle = (next) => {
    immediateRef.current = true;
    setStyle(next);
    try {
      localStorage.setItem(STYLE_KEY, next);
    } catch {
      // Lần sau về "Tất cả"
    }
  };

  const scrollBy = (direction) => scrollRef.current?.scrollBy({ left: direction * 280, behavior: "smooth" });

  // Không dùng <form>: bảng nằm trong <form> của trình soạn bộ thẻ, form lồng nhau sẽ gửi luôn form ngoài
  const applyPastedLink = async () => {
    if (!link.trim() || linkBusy) return;
    setLinkBusy(true);
    setLinkError("");
    try {
      const url = await resolvePastedImage(link);
      onSelect?.(url);
      setLink("");
    } catch (err) {
      setLinkError(err.response ? getApiErrorMessage(err) : err.message);
    } finally {
      setLinkBusy(false);
    }
  };

  const shown = images.filter((item) => !broken.has(item.id));
  const hide = (id) => setBroken((previous) => new Set(previous).add(id));
  const subject = String(query || initialQuery || "").trim();
  const aiUrls = aiSeed
    ? Array.from({ length: AI_VARIANTS }, (_, index) => aiImageUrl(subject, { style, seed: aiSeed * 10 + index }))
    : [];

  return (
    <div className="gg-imgpick mt-3 rounded-2xl border border-gg-border bg-gg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gg-text">{t("Gợi ý hình ảnh")}</p>
        <button type="button" onClick={onClose} className="gg-tool p-1.5" aria-label={t("Đóng")}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gg-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                immediateRef.current = true;
                setQuery((prev) => prev.trim());
                setSearchTick((n) => n + 1);
              }
            }}
            placeholder={t("Tìm hình ảnh (gõ tiếng Anh cho nhiều kết quả hơn)...")}
            className="w-full rounded-xl border border-gg-border bg-gg-bg py-2.5 pr-3 pl-9 text-sm text-gg-text outline-none focus:border-gg-accent"
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadFile?.(file);
              e.target.value = "";
            }}
          />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="gg-btn gap-2 px-4 py-2.5 text-sm">
            <Upload className="h-4 w-4" />
            {t("Tải lên")}
          </button>
        </div>
      </div>

      <div role="radiogroup" aria-label={t("Kiểu ảnh")} className="mt-3 flex flex-wrap gap-1.5">
        {IMAGE_STYLES.map((id) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={style === id}
            onClick={() => pickStyle(id)}
            className="gg-seg px-3 py-1 text-xs font-bold"
            data-active={style === id || undefined}
          >
            {t(STYLE_LABELS[id])}
          </button>
        ))}
      </div>

      <div className="relative mt-3">
        <button type="button" onClick={() => scrollBy(-1)} className="gg-imgpick__nav left-0" aria-label={t("Ảnh trước")}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => scrollBy(1)} className="gg-imgpick__nav right-0" aria-label={t("Ảnh sau")}>
          <ChevronRight className="h-4 w-4" />
        </button>
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scroll-smooth px-10 py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {loading ? (
            <ThematicLoader className="w-full py-1!" label={t("Đang tải ảnh gợi ý...")} />
          ) : error ? (
            <div className="flex min-h-28 w-full items-center justify-center px-4 text-center text-sm text-gg-danger-text">{error}</div>
          ) : !query.trim() ? (
            <div className="flex min-h-28 w-full items-center justify-center px-4 text-center text-sm text-gg-muted">
              {t("Nhập từ khóa để tìm ảnh gợi ý")}
            </div>
          ) : shown.length === 0 ? (
            <div className="flex min-h-28 w-full items-center justify-center px-4 text-center text-sm text-gg-muted">
              {t("Không tìm thấy ảnh phù hợp. Thử từ khóa tiếng Anh, đổi kiểu ảnh hoặc nhờ AI vẽ.")}
            </div>
          ) : (
            shown.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect?.(item.url)}
                className="gg-imgpick__tile"
                data-style={style}
                title={`${item.alt || t("Chọn ảnh này")} · ${item.source}`}
              >
                <img
                  src={item.thumb || item.url}
                  alt={item.alt || t("Gợi ý ảnh")}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => hide(item.id)}
                />
                <span className="gg-imgpick__source">{item.source}</span>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-bold text-gg-muted" htmlFor="gg-imgpick-link">
            <Link2 className="h-3.5 w-3.5" /> {t("Dán link ảnh hoặc link trang (Pinterest, bài viết...)")}
          </label>
          <div className="flex gap-2">
            <input
              id="gg-imgpick-link"
              type="url"
              inputMode="url"
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyPastedLink();
                }
              }}
              placeholder="https://..."
              className="min-w-0 flex-1 rounded-xl border border-gg-border bg-gg-bg px-3 py-2 text-sm text-gg-text outline-none focus:border-gg-accent"
            />
            <button type="button" onClick={applyPastedLink} disabled={!link.trim() || linkBusy} className="gg-btn px-3 py-2 text-sm disabled:opacity-50">
              {linkBusy ? t("Đang lấy...") : t("Dùng ảnh")}
            </button>
          </div>
          {linkError ? <p className="text-xs text-gg-danger-text">{linkError}</p> : null}
        </div>

        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-gg-muted">
            <Sparkles className="h-3.5 w-3.5" /> {t("Nhờ AI vẽ minh họa theo kiểu ảnh đã chọn")}
          </p>
          <button
            type="button"
            disabled={!subject}
            onClick={() => setAiSeed((seed) => seed + 1 + Math.floor(Math.random() * 1000))}
            className="gg-btn gap-2 px-3 py-2 text-sm disabled:opacity-50"
          >
            {aiSeed ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            {aiSeed ? t("Vẽ lại") : t("Vẽ bằng AI")}
          </button>
        </div>
      </div>

      {aiUrls.length ? (
        <div className="mt-3 flex gap-3 overflow-x-auto py-1">
          {aiUrls.map((url) => (
            <AiTile
              key={url}
              url={url}
              label={t("Ảnh AI cho “{subject}”", { subject })}
              onPick={(value) => onSelect?.(value)}
            />
          ))}
        </div>
      ) : null}
      <p className="mt-2 text-[11px] text-gg-muted">
        {t("Ảnh từ Openverse, Wikimedia Commons, Iconify và ảnh AI của Pollinations. Hãy tôn trọng giấy phép của tác giả khi chia sẻ.")}
      </p>
    </div>
  );
}

export default ImageSuggestPanel;
