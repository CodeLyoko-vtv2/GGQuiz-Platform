import { BookOpen } from "../icons";
import { mediaUrl } from "../../api/client";
import { t } from "../../i18n";

/**
 * Cuốn sách dựng khối: bìa trước ở trên, bìa sau, mép giấy xếp lớp, gáy và bóng đổ (styles/book3d.css).
 * Nhấc lên và quay mặt bìa về phía người xem khi phần tử `.gg-bookcard` bao ngoài được rê chuột hay focus.
 */
function Book3D({ book, className = "" }) {
  return (
    <span className={`gg-book3d ${className}`}>
      <span className="gg-book3d__shadow" aria-hidden="true" />
      <span className="gg-book3d__body">
        <span className="gg-book3d__back" aria-hidden="true" />
        <span className="gg-book3d__pages" aria-hidden="true" />
        <span className="gg-book3d__top" aria-hidden="true" />
        {/* Trang đầu sáng lên khi bìa hé mở (trang chi tiết sách); bình thường bị bìa che */}
        <span className="gg-book3d__light" aria-hidden="true" />
        <span className="gg-book3d__cover">
          {book.coverUrl ? (
            <img src={mediaUrl(book.coverUrl)} alt={t("Bìa sách {title}", { title: book.title })} loading="lazy" />
          ) : (
            <span className="gg-book3d__blank">
              <BookOpen className="h-9 w-9 shrink-0" />
              <span className="line-clamp-4">{book.title}</span>
            </span>
          )}
          {/* Mặt trong bìa: hiện khi bìa lật quá 90° lúc mở sách, che chữ bìa bị soi ngược */}
          <span className="gg-book3d__inside" aria-hidden="true" />
        </span>
      </span>
    </span>
  );
}

export default Book3D;
