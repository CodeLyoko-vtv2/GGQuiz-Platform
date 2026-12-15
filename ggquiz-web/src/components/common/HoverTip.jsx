import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Chú thích nổi theo phong cách giao diện. Vẽ thẳng vào body nên không bị khung thẻ
 * (clip-path, overflow, transform) cắt mất. Chữ cho trình đọc màn hình do nơi dùng tự ghi.
 */
function HoverTip({ label, className = "", children }) {
  const [at, setAt] = useState(null);

  useEffect(() => {
    if (!at) return undefined;
    const hide = () => setAt(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [at]);

  const show = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(rect.left + rect.width / 2, 80), window.innerWidth - 80);
    setAt({ x, y: rect.top });
  };

  return (
    <span className={className} onPointerEnter={show} onPointerLeave={() => setAt(null)}>
      {children}
      {at
        ? createPortal(
            <span className="gg-tip" style={{ left: at.x, top: at.y }} aria-hidden="true">
              {label}
            </span>,
            document.body
          )
        : null}
    </span>
  );
}

export default HoverTip;
