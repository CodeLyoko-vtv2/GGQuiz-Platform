import { useNavigate } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import useZoomOpen from "../../hooks/useZoomOpen";
import ShelfCard from "./ShelfCard";
import { shelfPath } from "../../domain/bookshelf";
import { playUiSound } from "../../utils/uiSound";

// Nhịp chuyển cảnh: kệ tiến lại gần xong thì mở vào bên trong
const OPEN_MS = 450;
const EASE = [0.22, 1, 0.36, 1];
const REST = { x: 0, y: 0, scale: 1, opacity: 1, filter: "blur(0px)", zIndex: 0 };

/** Lưới kệ sách. `returnFrom` là kệ vừa rời đi: nó thu lùi về chỗ cũ. */
function ShelfGrid({ shelves, returnFrom }) {
  const navigate = useNavigate();
  const { opening, open: zoomOpen, reducedMotion } = useZoomOpen({ duration: OPEN_MS, maxScale: 1.7 });

  const open = (shelf, element) => {
    if (opening) return;
    playUiSound("open");
    zoomOpen(shelf.id, element, () => navigate(shelfPath(shelf.id), { state: { fromLibrary: true } }));
  };

  const animationFor = (shelf) => {
    if (!opening) return REST;
    if (opening.id === shelf.id) return { ...REST, x: opening.x, y: opening.y, scale: opening.scale, zIndex: 30 };
    return { ...REST, scale: 0.86, opacity: 0.12, filter: "blur(3px)" };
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
          initial={entrance(shelf)}
          animate={animationFor(shelf)}
          transition={{ duration: OPEN_MS / 1000, ease: EASE }}
        >
          <ShelfCard shelf={shelf} index={index} onOpen={open} />
        </Motion.li>
      ))}
    </ul>
  );
}

export default ShelfGrid;
