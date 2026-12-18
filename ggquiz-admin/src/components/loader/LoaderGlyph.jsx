// Hình chuyển động của ThematicLoader. Cùng bản vẽ với ggquiz-web/src/components/common/LoaderGlyph.jsx: sửa thì sửa cả hai.

// Tám ký tự rune vẽ bằng nét, không phụ thuộc phông chữ của máy
const RUNES = [
  "M0-4V4M0-4L3-2M0-1L3 1",
  "M-2 4V-4L2-1V4",
  "M-1-4V4M-1-2L2 0L-1 2",
  "M-1 4V-4L3-1M-1 0L3 3",
  "M-1-4V4M-1-4L2-2L-1 0L2 4",
  "M2-4L-2 0L2 4",
  "M-2-4L2 4M2-4L-2 4",
  "M-2 4V-4L2 0V-4",
];

const SPARKS = [
  [9, 14],
  [55, 11],
  [58, 46],
  [13, 53],
  [32, 2],
];

/** Hình thoi tách đôi: nửa trái màu đỏ, nửa phải màu Radianite. */
function TacticalGlyph() {
  return (
    <svg viewBox="0 0 48 48" className="gg-loader__glyph gg-loader__glyph--tactical">
      <g className="gg-loader__spin">
        <path className="gg-loader__half gg-loader__half--left" d="M22 4L2 24L22 44V33L13 24L22 15Z" />
        <path className="gg-loader__half gg-loader__half--right" d="M26 4L46 24L26 44V33L35 24L26 15Z" />
      </g>
      <path className="gg-loader__core" d="M24 19L29 24L24 29L19 24Z" />
    </svg>
  );
}

/** Vòng ấn ký: hai vòng quay ngược nhau, ngọc ở giữa và hạt mana. `compact` bỏ chi tiết nhỏ. */
function ArcaneGlyph({ compact }) {
  return (
    <svg viewBox="0 0 64 64" className="gg-loader__glyph gg-loader__glyph--arcane">
      <g className="gg-loader__ring gg-loader__ring--outer">
        <circle cx="32" cy="32" r="29" />
        {compact ? null : <circle cx="32" cy="32" r="20" />}
        {compact
          ? null
          : RUNES.map((rune, index) => (
              <path key={rune} d={rune} transform={`rotate(${index * 45} 32 32) translate(32 7.6) scale(0.8)`} />
            ))}
      </g>
      <g className="gg-loader__ring gg-loader__ring--inner">
        <circle cx="32" cy="32" r="15" />
        <path d="M32 17L45 39.5H19Z" />
      </g>
      <path className="gg-loader__gem" d="M32 25L38 32L32 39L26 32Z" />
      {compact
        ? null
        : SPARKS.map(([x, y], index) => (
            <circle key={index} className="gg-loader__spark" cx={x} cy={y} r="1.4" style={{ animationDelay: `${index * 0.31}s` }} />
          ))}
    </svg>
  );
}

function LoaderGlyph({ style, compact = false }) {
  return style === "fantasy" ? <ArcaneGlyph compact={compact} /> : <TacticalGlyph />;
}

export default LoaderGlyph;
