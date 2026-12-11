import { SAVED_ICON_CLASS } from "./savedStyle";

/**
 * Một cụm thống kê "biểu tượng + số" trên thẻ.
 * `label` (ví dụ "lượt xem") chỉ hiện khi rê chuột và cho trình đọc màn hình.
 * `active` đánh dấu "đã lưu": chỉ biểu tượng đổi sang màu chủ đạo và tô đặc.
 */
function StatBadge({ icon: Icon, value, label, active = false }) {
  const count = Number(value || 0).toLocaleString("vi-VN");
  const text = `${count} ${label}${active ? " (bạn đã lưu)" : ""}`;
  return (
    <span className="inline-flex items-center gap-1" title={text}>
      <Icon
        className={`h-3.5 w-3.5 shrink-0 ${active ? SAVED_ICON_CLASS : ""}`}
        fill={active ? "currentColor" : "none"}
        aria-hidden="true"
      />
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

export default StatBadge;
