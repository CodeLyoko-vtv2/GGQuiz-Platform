import { useState } from "react";
import { createPortal } from "react-dom";

/**
 * Chú thích vuông bên phải biểu tượng khi thanh điều hướng thu gọn.
 * Vẽ thẳng vào body vì vùng cuộn của thanh sẽ cắt mất phần tràn ngang.
 */
function SideTooltip({ label, enabled, className = "", children }) {
  const [position, setPosition] = useState(null);

  const show = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition({ top: rect.top + rect.height / 2, left: rect.right + 14 });
  };
  const hide = () => setPosition(null);

  return (
    <div
      className={className}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={hide}
    >
      {children}
      {enabled && position
        ? createPortal(
            <div
              role="tooltip"
              style={position}
              className="pointer-events-none fixed z-[120] -translate-y-1/2 border border-gg-accent bg-gg-panel px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-gg-text shadow-lg"
            >
              {label}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export default SideTooltip;
