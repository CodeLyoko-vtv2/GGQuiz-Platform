import { SAVED_ICON_CLASS } from "./savedStyle";
import { intlLocale, t } from "../../i18n";

/**
 * Một cụm thống kê "biểu tượng + số" trên thẻ.
 * `label` (ví dụ "lượt xem") chỉ hiện khi rê chuột và cho trình đọc màn hình.
 * `active` đánh dấu "đã lưu": chỉ biểu tượng đổi sang màu chủ đạo và tô đặc.
 */
function StatBadge({ icon: Icon, value, label, active = false }) {
  const count = Number(value || 0).toLocaleString(intlLocale());
  const text = `${count} ${label}${active ? t(" (bạn đã lưu)") : ""}`;
  return (
    <span className="inline-flex items-center gap-1" title={text}>
      <Icon
        className={`h-3.5 w-3.5 shrink-0 ${active ? SAVED_ICON_CLASS : ""}`}
        // Không truyền fill khi chưa lưu: icon dạng khối (game-icons) sẽ tàng hình nếu fill="none"
        {...(active ? { fill: "currentColor" } : null)}
        aria-hidden="true"
      />
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

export default StatBadge;
