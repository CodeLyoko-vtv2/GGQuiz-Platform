import { Link } from "react-router-dom";
import { shelfPath } from "../../domain/bookshelf";
import { isPlainClick } from "../../hooks/useZoomOpen";
import { playHoverSound } from "../../utils/uiSound";
import ResourceStats from "../resources/ResourceStats";
import Bookcase from "./Bookcase";
import { t } from "../../i18n";

/** Một kệ ở màn hình ngoài: tủ sách, bên dưới là bảng tên và số sách. */
function ShelfCard({ shelf, index, opening = false, onOpen }) {
  return (
    <Link
      to={shelfPath(shelf.id)}
      className="gg-shelf"
      data-opening={opening || undefined}
      onPointerEnter={(event) => {
        // Tiếng trượt đi cùng sách nghiêng ra, nên kệ trống thì im
        if (event.pointerType === "mouse" && !opening && shelf.bookCount > 0) playHoverSound("slide");
      }}
      onClick={(event) => {
        // Bấm kèm phím hay chuột giữa để mở thẻ mới thì giữ nguyên hành vi của liên kết
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onOpen(shelf, event.currentTarget);
      }}
    >
      <Bookcase
        seed={Number(shelf.id) || index + 100}
        code={String(index + 1).padStart(2, "0")}
        bookCount={shelf.bookCount}
        titles={(shelf.books || []).slice(0, 2).map((book) => book.title)}
      />
      <span className="gg-shelf__plate">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="font-display text-lg leading-snug font-bold [overflow-wrap:anywhere]">{shelf.title}</h2>
          {shelf.description ? <span className="line-clamp-2 text-sm text-gg-muted">{shelf.description}</span> : null}
          <ResourceStats type="bookshelf" item={shelf} className="mt-auto pt-1 text-xs text-gg-muted" />
        </span>
        <span className="gg-shelf__more">{t("Xem chi tiết ➔")}</span>
      </span>
    </Link>
  );
}

export default ShelfCard;
