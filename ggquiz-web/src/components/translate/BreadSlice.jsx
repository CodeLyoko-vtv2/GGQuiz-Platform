import { useId, useLayoutEffect, useRef, useState } from "react";
import { breadSlicePath } from "../../domain/breadSlice";
import useUiStyle from "../../hooks/useUiStyle";

// Vài nét cổ ngữ, vẽ trong ô 12 × 16 quanh gốc tọa độ
const RUNES = [
  "M-3-7V7M-3-7 4-3-3 1",
  "M-3-7V7M-3-2 4 3V7",
  "M0-7V7M0-7-4-2M0-7 4-2",
  "M-3 7V-7L3 7V-7",
  "M-4-7 4 7M4-7-4 7",
  "M0-7 4 0 0 7-4 0Z",
  "M-3-7V7M-3-7 3-3-3 1 3 7",
  "M-4-7H4L-4 7H4",
  "M0-7V7M-4-3 0 1 4-3",
  "M-3-7V7M3-7V7M-3-2 3 2",
  "M2-7-3 0 2 7",
  "M-4 7 0-7 4 7M-2 1H2",
];

// Lỗ khí trên ruột bánh: [x, y] theo tỉ lệ khung, r theo px
const PORES = [
  [0.16, 0.27, 5], [0.79, 0.2, 3], [0.88, 0.46, 6], [0.12, 0.62, 3.5], [0.3, 0.83, 4.5],
  [0.67, 0.77, 3], [0.54, 0.16, 3.5], [0.84, 0.7, 4], [0.22, 0.45, 2.5], [0.62, 0.4, 2],
];

const triangle = (r, start) =>
  `${[0, 120, 240]
    .map((turn, i) => {
      const angle = ((start + turn) * Math.PI) / 180;
      return `${i ? "L" : "M"}${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
    })
    .join("")}Z`;

/** Fantasy: lỗ khí và ma pháp trận chìm mờ, như chữ đang thấm vào lát bánh. */
function FantasyCrumb({ width, height }) {
  const r = Math.min(width, height) * 0.32;
  return (
    <>
      <g className="gg-bread__pores">
        {PORES.map(([x, y, size]) => (
          <ellipse key={`${x}-${y}`} cx={x * width} cy={y * height} rx={size} ry={size * 0.65} />
        ))}
      </g>
      <g className="gg-bread__sigil" transform={`translate(${width / 2} ${height * 0.54})`}>
        <circle r={r} />
        <circle r={r * 0.76} />
        <circle r={r * 0.38} />
        <path d={triangle(r * 0.76, -90)} />
        <path d={triangle(r * 0.76, 90)} />
        {RUNES.map((rune, index) => (
          <path
            key={rune}
            d={rune}
            transform={`rotate(${(index * 360) / RUNES.length}) translate(0 ${-r * 0.88}) scale(${r / 130})`}
          />
        ))}
      </g>
    </>
  );
}

/** Valorant: lưới tọa độ HUD và dấu thập ở bốn góc. */
function ValorantCrumb({ width, height, gridId }) {
  const crosses = [
    [44, 50],
    [width - 44, 50],
    [30, height - 16],
    [width - 30, height - 16],
  ];
  return (
    <>
      <pattern id={gridId} width="28" height="28" patternUnits="userSpaceOnUse">
        <path className="gg-bread__gridline" d="M28 0H0V28" />
      </pattern>
      <rect width={width} height={height} fill={`url(#${gridId})`} />
      <path
        className="gg-bread__cross"
        d={crosses.map(([x, y]) => `M${x - 5} ${y}h10M${x} ${y - 5}v10`).join("")}
      />
    </>
  );
}

/**
 * Khung một lát "bánh mì chuyển ngữ": hình vẽ đo theo kích thước thật của khung rồi nằm sau nội dung.
 * `busy` làm hào quang đập theo nhịp; mỗi lần `pulse` đổi (có bản dịch mới) viền lóe sáng một lần.
 */
function BreadSlice({ children, busy = false, pulse = "", className = "" }) {
  const { uiStyle } = useUiStyle();
  const rootRef = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const id = `gg-bread-${useId().replace(/\W/g, "")}`;

  useLayoutEffect(() => {
    const node = rootRef.current;
    const measure = () => {
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      setSize((current) =>
        current.width === width && current.height === height ? current : { width, height }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const path = size.width ? breadSlicePath(uiStyle, size.width, size.height) : "";

  return (
    <div ref={rootRef} className={`gg-bread ${className}`} data-busy={busy}>
      {path ? (
        <svg className="gg-bread__art" width={size.width} height={size.height} aria-hidden="true" focusable="false">
          <clipPath id={id}>
            <path d={path} />
          </clipPath>
          <path className="gg-bread__crumb" d={path} />
          {/* Viền vẽ bằng nét dày rồi cắt theo chính lát bánh, nên lớp vỏ dày đều mọi phía */}
          <g clipPath={`url(#${id})`}>
            {uiStyle === "fantasy" ? (
              <FantasyCrumb {...size} />
            ) : (
              <ValorantCrumb {...size} gridId={`${id}-grid`} />
            )}
            <path className="gg-bread__crust gg-bread__crust--inner" d={path} />
            <path className="gg-bread__crust gg-bread__crust--body" d={path} />
            <path className="gg-bread__ticks" d={path} />
            <path className="gg-bread__crust gg-bread__crust--rim" d={path} />
          </g>
          <path className="gg-bread__edge" d={path} />
          {pulse ? <path key={pulse} className="gg-bread__flash" d={path} /> : null}
        </svg>
      ) : null}
      <div className="gg-bread__body">{children}</div>
    </div>
  );
}

export default BreadSlice;
