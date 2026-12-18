/** Màu chữ dễ đọc nhất (trắng hoặc mực đậm) trên một màu nền #rgb / #rrggbb do người dùng chọn. */
const INK = "#0f1923";
const PAPER = "#ffffff";

const channel = (v) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex) => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return null;
  const full = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

export function readableTextOn(background) {
  const l = luminance(background);
  if (l === null) return PAPER;
  const withPaper = 1.05 / (l + 0.05);
  const withInk = (l + 0.05) / (luminance(INK) + 0.05);
  return withInk > withPaper ? INK : PAPER;
}
