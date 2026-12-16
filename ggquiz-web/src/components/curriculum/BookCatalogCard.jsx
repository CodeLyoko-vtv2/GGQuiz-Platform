import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ResourceActionDropdown from "../common/ResourceActionDropdown";
import Book3D from "../library/Book3D";
import ResourceStats from "../resources/ResourceStats";
import { gradeLabel } from "../../domain/dataLabels";
import { bookTypeOf } from "../../domain/textbook";
import useZoomOpen, { isPlainClick, zoomProps } from "../../hooks/useZoomOpen";
import { playPageFlip } from "../../utils/pageFlipSound";
import { isUiSoundOn } from "../../utils/uiSound";
import { t } from "../../i18n";

const OPEN_MS = 440;
let lastRustle = 0;

/** Tiếng sột soạt khẽ của trang giấy khi rê chuột qua sách; theo công tắc hiệu ứng, lướt nhanh không dồn tiếng. */
function rustle() {
  const now = performance.now();
  if (!isUiSoundOn() || now - lastRustle < 220) return;
  lastRustle = now;
  playPageFlip({ gain: 0.12, length: 0.6 });
}

/**
 * Thẻ sách: cuốn sách dựng khối, bảng tên và menu "..." ở góc trên bên phải. Bấm thì cuốn sách lao về phía
 * người đọc rồi mở trang sách (giống bộ thẻ, bí kíp, kệ sách).
 * `onChange(patch)`: trang tự giữ danh sách (ví dụ "Đã lưu"); không truyền thì thẻ tự nhớ trạng thái lưu.
 */
function BookCatalogCard({ book, onChange }) {
  const navigate = useNavigate();
  const { opening, open } = useZoomOpen({ duration: OPEN_MS, maxScale: 2.2 });
  const [own, setOwn] = useState({ id: null, change: null });
  const item = !onChange && own.id === book.id ? { ...book, ...own.change } : book;
  const change =
    onChange ||
    ((patch) =>
      setOwn((current) => ({ id: book.id, change: { ...(current.id === book.id ? current.change : null), ...patch } })));
  const path = `/curriculum/${item.id}`;

  return (
    <article
      className="gg-bookcard gg-zoom"
      {...zoomProps(opening, item.id)}
      onPointerEnter={(event) => event.pointerType === "mouse" && !opening && rustle()}
    >
      <Link
        to={path}
        className="gg-bookcard__hit"
        onClick={(event) => {
          // Bấm kèm phím hay chuột giữa để mở thẻ mới thì giữ nguyên hành vi của liên kết
          if (!isPlainClick(event)) return;
          event.preventDefault();
          rustle();
          open(item.id, event.currentTarget.closest("article"), () => navigate(path, { state: { fromZoom: true } }));
        }}
      >
        <Book3D book={item} />
        <span className="gg-bookcard__plate">
          <h2 className="line-clamp-2 pr-8 text-sm font-bold leading-snug [overflow-wrap:anywhere]">{item.title}</h2>
          <span className="text-xs text-gg-muted">
            {t(bookTypeOf(item))} · {gradeLabel(item.grade)}
          </span>
          <ResourceStats type="textbook" item={item} className="pt-1 text-xs text-gg-muted" />
          <span className="mt-auto flex flex-wrap items-end justify-between gap-x-2 gap-y-1 pt-1">
            <span className="font-display text-[11px] font-bold tracking-wide whitespace-nowrap text-gg-accent-text uppercase">
              {item.pdfUrl ? t("PDF + Lời giải") : t("Lời giải")}
            </span>
            <span className="shrink-0 text-xs font-bold text-gg-accent-text">{t("Xem chi tiết ➔")}</span>
          </span>
        </span>
      </Link>
      <div className="gg-bookcard__menu">
        <ResourceActionDropdown type="textbook" resource={item} onChange={change} />
      </div>
    </article>
  );
}

export default BookCatalogCard;
