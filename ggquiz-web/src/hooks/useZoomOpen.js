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

/** Bấm thường (không kèm phím, không phải chuột giữa): được phép thay điều hướng bằng chuyển cảnh. */
export const isPlainClick = (event) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Thuộc tính cho phần tử mang lớp `gg-zoom`: phần tử được chọn lao vào giữa màn hình, còn lại lùi xuống.
 * Chuyển động nằm trong CSS (components.css) nên lưới dài không phải tính lại bằng JavaScript.
 */
export function zoomProps(opening, id) {
  if (!opening) return {};
  if (opening.id !== id) return { "data-zoom": "out" };
  const { x, y, scale } = opening;
  return { "data-zoom": "in", style: { "--zx": `${x}px`, "--zy": `${y}px`, "--zs": scale } };
}

/**
 * Chuyển cảnh "tiến lại gần rồi mở vào trong" của kệ sách, balo, xấp bài và cuộn bí kíp.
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
