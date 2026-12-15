import { useCallback, useSyncExternalStore } from "react";
import { BookOpen, Bookmark, ClipboardCheck, Completed, Decks, Download, Eye, Share2, Stages } from "../icons";
import HoverTip from "../common/HoverTip";
import { SAVED_ICON_CLASS } from "../common/savedStyle";
import { getStats, subscribeStats } from "../../utils/resourceStats";
import { intlLocale, t } from "../../i18n";

/*
 * Chỉ số của từng loại học liệu. `key` là tên chỉ số máy chủ trả về; `from` đọc con số đã có sẵn trong dữ
 * liệu của thẻ (dùng khi chưa hỏi được máy chủ). Lượt lưu lấy số của thẻ trước vì vừa bấm là đổi.
 */
const views = { key: "views", icon: Eye, label: () => t("lượt xem") };
const saves = { key: "saves", icon: Bookmark, label: () => t("lượt lưu"), from: (item) => item.saveCount, saved: true };
const shares = { key: "shares", icon: Share2, label: () => t("lượt chia sẻ") };
const completions = { key: "completions", icon: Completed, label: () => t("lượt hoàn thành") };

const METRICS = {
  studyset: [
    { key: "terms", icon: Decks, label: () => t("thuật ngữ"), from: (item) => item.cardCount },
    completions,
    { ...views, from: (item) => item.viewCount },
    saves,
    shares,
  ],
  exam: [
    { key: "attempts", icon: ClipboardCheck, label: () => t("lượt thi"), from: (item) => item.attemptCount },
    { key: "downloads", icon: Download, label: () => t("lượt tải"), from: (item) => item.downloadCount },
    views,
    saves,
    shares,
  ],
  bookshelf: [
    { key: "books", icon: BookOpen, label: () => t("cuốn sách"), from: (item) => item.bookCount },
    views,
    saves,
    shares,
  ],
  textbook: [{ ...completions, key: "finished", label: () => t("người đọc xong") }, views, saves, shares],
  folder: [
    { key: "stages", icon: Stages, label: () => t("chặng"), from: (item) => item.itemCount },
    completions,
    views,
    saves,
    shares,
  ],
};

const full = (value) => Number(value).toLocaleString(intlLocale());
const compact = (value) =>
  value >= 10_000
    ? Number(value).toLocaleString(intlLocale(), { notation: "compact", maximumFractionDigits: 1 })
    : full(value);

/**
 * Hàng "biểu tượng + số" trên thẻ học liệu.
 * `hitSelector`: thẻ có liên kết phủ kín đè lên nội dung thì hàng này phải nằm trên để rê chuột được,
 * và chuyển cú bấm lại cho liên kết đó. `omit`: chỉ số mà thẻ đã ghi bằng chữ ở chỗ khác.
 */
function ResourceStats({ type, item, hitSelector, omit, className = "" }) {
  const subscribe = useCallback((listener) => subscribeStats(type, item.id, listener), [type, item.id]);
  const stats = useSyncExternalStore(subscribe, () => getStats(type, item.id));

  const open = (event) => {
    const link = event.currentTarget.closest("li, article")?.querySelector(hitSelector);
    if (!link) return;
    if (event.metaKey || event.ctrlKey) window.open(link.href, "_blank", "noopener");
    else link.click();
  };

  return (
    <span
      className={`gg-metrics ${hitSelector ? "gg-metrics--above" : ""} ${className}`}
      onClick={hitSelector ? open : undefined}
    >
      {METRICS[type].map(({ key, icon: Icon, label, from, saved }) => {
        if (omit === key) return null;
        const local = from?.(item);
        const value = saved ? (local ?? stats?.[key]) : (stats?.[key] ?? local);
        if (value === undefined || value === null) return null;
        const active = Boolean(saved && item.isSaved);
        const text = `${full(value)} ${label()}${active ? t(" (bạn đã lưu)") : ""}`;
        return (
          <HoverTip key={key} label={text} className="gg-metric">
            <Icon
              className={`h-3.5 w-3.5 shrink-0 ${active ? SAVED_ICON_CLASS : ""}`}
              // Không truyền fill khi chưa lưu: icon dạng khối (game-icons) sẽ tàng hình nếu fill="none"
              {...(active ? { fill: "currentColor" } : null)}
              aria-hidden="true"
            />
            <span aria-hidden="true">{compact(value)}</span>
            <span className="sr-only">{text}</span>
          </HoverTip>
        );
      })}
    </span>
  );
}

export default ResourceStats;
