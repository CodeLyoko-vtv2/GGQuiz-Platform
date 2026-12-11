import { useState } from "react";

/** Mảnh vỡ văng ra từ một điểm (tự biến mất sau hiệu ứng CSS). */
function Burst({ x, y, color, count = 14, spread = 70 }) {
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const distance = spread * (0.5 + Math.random() * 0.7);
      return { dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance };
    })
  );

  return pieces.map((piece, i) => (
    <span
      key={i}
      className="gg-particle"
      style={{ left: x, top: y, "--dx": `${piece.dx}px`, "--dy": `${piece.dy}px`, "--color": color }}
    />
  ));
}

export default Burst;
