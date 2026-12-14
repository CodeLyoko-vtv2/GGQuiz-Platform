import { useNavigate } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import useZoomOpen from "../../hooks/useZoomOpen";
import ShelfCard from "./ShelfCard";
import { shelfPath } from "../../domain/bookshelf";
import { playUiSound } from "../../utils/uiSound";

// Nhịp chuyển cảnh: tủ lao vào giữa màn hình rồi mở vào bên trong
const OPEN_MS = 480;
const EASE = [0.55, 0, 0.2, 1];
// Chỉ đổi transform và opacity: làm mờ cả lưới tủ sách thì giật khi có nhiều kệ
const REST = { x: 0, y: 0, scale: 1, opacity: 1, zIndex: 0 };

/** Lưới kệ sách. `returnFrom` là kệ vừa rời đi: nó thu lùi về chỗ cũ. */
function ShelfGrid({ shelves, returnFrom, badgeFor }) {
  const navigate = useNavigate();
  const { opening, open: zoomOpen, reducedMotion } = useZoomOpen({ duration: OPEN_MS, maxScale: 2.8 });

  const open = (shelf, element) => {
    if (opening) return;
    playUiSound("open");
    zoomOpen(shelf.id, element, () => navigate(shelfPath(shelf.id), { state: { fromLibrary: true } }));
  };

  const animationFor = (shelf) => {
    if (!opening) return REST;
    if (opening.id !== shelf.id) return { ...REST, scale: 0.86, opacity: 0.1 };
    const { x, y, scale } = opening;
    return { ...REST, x, y, scale, opacity: [1, 1, 0], zIndex: 40 };
  };

  const entrance = (shelf) => {
    if (!returnFrom || reducedMotion) return false;
    return shelf.id === returnFrom ? { scale: 1.3, zIndex: 30 } : { scale: 0.9, opacity: 0 };
  };

  return (
    <ul className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {shelves.map((shelf, index) => (
        <Motion.li
          key={shelf.id}
          className="relative"
          data-tour={index === 0 ? "shelf-first" : undefined}
          initial={entrance(shelf)}
          animate={animationFor(shelf)}
          transition={{ duration: OPEN_MS / 1000, ease: EASE }}
        >
          {badgeFor?.(shelf)}
          <ShelfCard shelf={shelf} index={index} opening={opening?.id === shelf.id} onOpen={open} />
        </Motion.li>
      ))}
    </ul>
  );
}

export default ShelfGrid;
