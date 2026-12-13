import { Link } from "react-router-dom";
import { mediaUrl } from "../../api/client";
import { shelfPath } from "../../domain/bookshelf";
import ShelfArt from "./ShelfArt";
import { t } from "../../i18n";

/** Một kệ ở màn hình ngoài: ảnh bìa (hoặc hình minh họa), tên, mô tả và số sách điện tử. */
function ShelfCard({ shelf, index, onOpen }) {
  return (
    <Link
      to={shelfPath(shelf.id)}
      data-sfx="hover"
      className="gg-shelf"
      onClick={(event) => {
        // Bấm kèm phím hay chuột giữa để mở thẻ mới thì giữ nguyên hành vi của liên kết
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(shelf, event.currentTarget);
      }}
    >
      <span className="gg-shelf__frame">
        <span className="gg-shelf__art">
          <span className="gg-shelf__mark" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          {shelf.thumbnailUrl ? (
            <img src={mediaUrl(shelf.thumbnailUrl)} alt="" loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <ShelfArt seed={Number(shelf.id) || index + 100} />
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1.5 p-4">
          <h2 className="font-display text-lg leading-snug font-bold [overflow-wrap:anywhere]">{shelf.title}</h2>
          {shelf.description ? <span className="line-clamp-2 text-sm text-gg-muted">{shelf.description}</span> : null}
          <span className="mt-auto pt-2 font-mono text-xs font-bold text-gg-accent">
            {t("{count} sách điện tử", { count: shelf.bookCount })}
          </span>
        </span>
      </span>
    </Link>
  );
}

export default ShelfCard;
