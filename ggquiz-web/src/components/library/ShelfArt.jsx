/**
 * Hình minh họa mặc định cho kệ chưa có ảnh bìa, vẽ bằng SVG và tô theo token của phong cách:
 * Valorant là kho lưu trữ dữ liệu chiến thuật, Fantasy là tủ sách cổ.
 */
import useUiStyle from "../../hooks/useUiStyle";

const ROWS = [62, 118, 174];

// Cùng một kệ luôn ra cùng một cách xếp
function random(seed) {
  let value = (seed % 2147483646) + 1;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Xếp các ô từ trái sang phải trên một tầng cho đến khi hết chỗ. */
function fillRow(next, { minWidth, maxWidth, minHeight, maxHeight, gap }) {
  const items = [];
  let x = 30;
  for (;;) {
    const width = minWidth + next() * (maxWidth - minWidth);
    if (x + width > 290) return items;
    items.push({ x, width, height: minHeight + next() * (maxHeight - minHeight), tone: next() });
    x += width + gap;
  }
}

function TacticalRack({ next }) {
  return (
    <>
      <rect width="320" height="200" style={{ fill: "var(--gg-hero-bg)" }} />
      <g style={{ stroke: "var(--gg-hero-text)" }} strokeOpacity="0.07">
        {Array.from({ length: 15 }, (_, index) => (
          <path key={index} d={`M${(index + 1) * 20} 0V200`} />
        ))}
      </g>
      {ROWS.map((floor) => (
        <g key={floor}>
          {fillRow(next, { minWidth: 18, maxWidth: 34, minHeight: 34, maxHeight: 44, gap: 4 }).map((item) => (
            <g key={item.x}>
              <path
                d={`M${item.x} ${floor}V${floor - item.height + 5}l5 -5H${item.x + item.width}V${floor}Z`}
                style={{ fill: "#2f4052", stroke: "#566a80" }}
              />
              <rect
                x={item.x + 4}
                y={floor - item.height + 9}
                width={item.width - 8}
                height="3"
                style={{ fill: item.tone > 0.66 ? "var(--gg-accent)" : item.tone > 0.33 ? "var(--gg-accent-2)" : "#7d8ea0" }}
              />
              <rect x={item.x + 4} y={floor - 10} width="4" height="4" style={{ fill: "var(--gg-accent-2)" }} opacity={item.tone} />
            </g>
          ))}
          <rect x="18" y={floor} width="284" height="6" style={{ fill: "#3d5166" }} />
          <path d={`M18 ${floor + 6}H302`} style={{ stroke: "var(--gg-accent)" }} strokeOpacity="0.5" />
        </g>
      ))}
      {[14, 298].map((x) => (
        <g key={x}>
          <rect x={x} y="8" width="8" height="184" style={{ fill: "#46596e" }} />
          {[18, 62, 118, 174].map((y) => (
            <rect key={y} x={x + 2} y={y} width="4" height="4" style={{ fill: "#a9b8c9" }} />
          ))}
        </g>
      ))}
    </>
  );
}

const SPINES = ["#7a2f3a", "#2f5a48", "#2d4373", "#5b3a78", "#8a5a23", "#3f4a5a"];

function AncientCabinet({ next }) {
  return (
    <>
      <rect width="320" height="200" fill="#3b2617" />
      <path d="M22 192V34Q22 8 160 8t138 26v158Z" fill="#24160d" style={{ stroke: "var(--gg-accent-2)" }} strokeWidth="2" />
      {ROWS.map((floor) => (
        <g key={floor}>
          {fillRow(next, { minWidth: 9, maxWidth: 19, minHeight: 30, maxHeight: 45, gap: 1.5 }).map((item) => (
            <g key={item.x}>
              <rect x={item.x} y={floor - item.height} width={item.width} height={item.height} rx="1.5" fill={SPINES[Math.floor(item.tone * SPINES.length)]} />
              <path
                d={`M${item.x} ${floor - item.height + 7}h${item.width}M${item.x} ${floor - 8}h${item.width}`}
                style={{ stroke: "var(--gg-accent-2)" }}
                strokeOpacity="0.75"
              />
            </g>
          ))}
          <rect x="24" y={floor} width="272" height="7" fill="#5c3c22" />
          <path d={`M24 ${floor + 1}H296`} style={{ stroke: "var(--gg-accent-2)" }} strokeOpacity="0.6" />
        </g>
      ))}
      <circle cx="160" cy="14" r="5" style={{ fill: "var(--gg-accent-2)" }} />
      <path d="M136 14h16m16 0h16" style={{ stroke: "var(--gg-accent-2)" }} strokeWidth="1.5" />
    </>
  );
}

function ShelfArt({ seed }) {
  const { uiStyle } = useUiStyle();
  const Art = uiStyle === "fantasy" ? AncientCabinet : TacticalRack;
  return (
    <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="h-full w-full">
      <Art next={random(seed * 997 + 13)} />
    </svg>
  );
}

export default ShelfArt;
