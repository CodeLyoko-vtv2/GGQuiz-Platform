// Pháo hoa mừng sinh nhật: các chùm hạt bung ra bằng CSS, không chặn thao tác.
import { createPortal } from "react-dom";

const COLORS = ["#ffd34d", "#ff4655", "#35e6f0", "#b48cff", "#6dff9c", "#ff9a3d"];
const BURSTS = [
  { x: 22, y: 28, delay: 0.3 },
  { x: 76, y: 22, delay: 0.85 },
  { x: 50, y: 16, delay: 1.35 },
  { x: 33, y: 52, delay: 1.9 },
  { x: 68, y: 46, delay: 2.4 },
];
const SPARKS = 28;

function Fireworks() {
  return createPortal(
    <div className="gg-fireworks" aria-hidden="true">
      {BURSTS.map((burst, index) => (
        <span key={index} className="gg-fireworks__burst" style={{ left: `${burst.x}%`, top: `${burst.y}%` }}>
          {Array.from({ length: SPARKS }, (_, spark) => (
            <span
              key={spark}
              className="gg-fireworks__spark"
              style={{
                "--angle": `${(360 / SPARKS) * spark}deg`,
                "--reach": `${spark % 2 ? 110 : 165}px`,
                "--color": COLORS[(index + spark) % COLORS.length],
                animationDelay: `${burst.delay}s`,
              }}
            />
          ))}
        </span>
      ))}
    </div>,
    document.body
  );
}

export default Fireworks;
