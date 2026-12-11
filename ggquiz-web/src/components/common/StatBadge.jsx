import { SAVED_CLASS } from "./savedStyle";

/**
 * Một cụm thống kê "biểu tượng + số" trên thẻ.
 * `label` (ví dụ "lượt xem") chỉ hiện khi rê chuột và cho trình đọc màn hình.
 * `active` bật kiểu "đã lưu" (giống mục Bỏ lưu trong menu "...").
 */
function StatBadge({ icon: Icon, value, label, active = false }) {
  const count = Number(value || 0).toLocaleString("vi-VN");
  const text = `${count} ${label}${active ? " (bạn đã lưu)" : ""}`;
  return (
    <span
      className={`inline-flex items-center gap-1 ${active ? `rounded border px-1.5 py-0.5 ${SAVED_CLASS}` : ""}`}
      title={text}
    >
      <Icon
        className="h-3.5 w-3.5 shrink-0"
        fill={active ? "currentColor" : "none"}
        aria-hidden="true"
      />
      <span aria-hidden="true">{count}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

export default StatBadge;
