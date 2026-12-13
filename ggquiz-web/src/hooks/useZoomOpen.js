import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

/** Phép dịch và phóng đưa `element` ra giữa vùng nội dung. */
function zoomTo(element, maxScale) {
  const rect = element.getBoundingClientRect();
  const area = element.closest("main")?.getBoundingClientRect();
  const centerX = area ? area.left + area.width / 2 : window.innerWidth / 2;
  return {
    x: centerX - (rect.left + rect.width / 2),
    y: window.innerHeight / 2 - (rect.top + rect.height / 2),
    scale: Math.max(1.08, Math.min(maxScale, (window.innerWidth * 0.82) / rect.width, (window.innerHeight * 0.74) / rect.height)),
  };
}

/**
 * Chuyển cảnh "tiến lại gần rồi mở vào trong" của kệ sách và balo.
 * `open(id, element, go)` phóng to `element` rồi gọi `go`; người chọn giảm chuyển động thì đi ngay.
 */
export default function useZoomOpen({ duration, maxScale }) {
  const reducedMotion = useReducedMotion();
  const [opening, setOpening] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const open = (id, element, go) => {
    if (opening) return;
    if (reducedMotion) {
      go();
      return;
    }
    setOpening({ id, ...zoomTo(element, maxScale) });
    timer.current = setTimeout(go, duration);
  };

  return { opening, open, reducedMotion };
}
