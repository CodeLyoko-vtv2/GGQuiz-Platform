import { useRef, useState } from "react";

const START_PX = 8;
const DECIDE_PX = 110;

/**
 * Kéo / vuốt ngang để phân loại: phải là "known", trái là "learning".
 * Trả về `drag` (px đang kéo, có dấu) và `handlers` gắn vào phần tử được kéo.
 * Nút bấm bên trong và vùng đang cuộn ngang (`data-swipe`) giữ nguyên hành vi của chúng.
 */
export default function useSwipeDecision({ enabled, onDecide }) {
  const [drag, setDrag] = useState(0);
  const gesture = useRef(null);
  const dragged = useRef(false);

  const release = () => {
    gesture.current = null;
    setDrag(0);
  };

  const handlers = {
    onPointerDown(event) {
      dragged.current = false;
      if (!enabled || event.button !== 0 || event.target.closest("button, a, [data-swipe]")) return;
      gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
    },
    onPointerMove(event) {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      const dx = event.clientX - current.x;
      if (!current.active) {
        if (Math.abs(dx) < START_PX) return;
        // Vuốt dọc là cuộn trang, không phải phân loại
        if (Math.abs(event.clientY - current.y) > Math.abs(dx)) {
          gesture.current = null;
          return;
        }
        current.active = true;
        dragged.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      setDrag(dx);
    },
    onPointerUp(event) {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      const dx = event.clientX - current.x;
      release();
      if (current.active && Math.abs(dx) >= DECIDE_PX) onDecide(dx > 0 ? "known" : "learning", dx);
    },
    onPointerCancel: release,
    // Cú bấm sinh ra sau khi kéo không được tính là bấm để xòe bài
    onClickCapture(event) {
      if (!dragged.current) return;
      dragged.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };

  return { drag, strength: Math.min(1, Math.abs(drag) / DECIDE_PX), handlers };
}
