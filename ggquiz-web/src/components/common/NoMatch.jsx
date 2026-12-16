import { SearchX } from "lucide-react";
import { t } from "../../i18n";

/** Trạng thái trống khi ô tìm kiếm của trang không khớp mục nào (`message`: lý do khác, ví dụ bộ lọc). */
function NoMatch({ query, message }) {
  return (
    <div className="gg-empty px-6 py-14 text-center" role="status">
      <SearchX className="mx-auto h-8 w-8 text-gg-muted" />
      <p className="mt-3 font-bold [overflow-wrap:anywhere]">{message || t("Không có mục nào khớp với “{query}”. Thử từ khóa khác nhé.", { query })}</p>
    </div>
  );
}

export default NoMatch;
