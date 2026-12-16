// Hình bong bóng hội thoại kiểu Manga, 9 sắc thái theo bảng mẫu: CƠ BẢN, SUY NGẪM, THÌ THẦM, LA HÉT, GÀO THÉT,
// TO NỮA!, MA QUÁI, CÔNG NGHỆ, MƠ MÀNG. Thuần, không import gì (kiểm thử: test/companionPresence.test.js).
// Mỗi hình vẽ trong khung w × (h + TAIL): thân trong [0, w] × [0, h], đuôi chĩa xuống góc dưới bên phải
// (Siêu thú đứng ở góc dưới bên phải màn hình). Màu, nét đứt và cỡ nét do CSS (styles/mangaBubble.css) quyết định.

export const BUBBLE_KINDS = ["basic", "think", "whisper", "shout", "roar", "blast", "spooky", "tech", "dream"];
export const TAIL = 26;

const round = (value) => Math.round(value * 10) / 10;
const point = ([x, y]) => `${round(x)} ${round(y)}`;

/** Số giả ngẫu nhiên ổn định theo hạt giống: gai nhọn không nhảy lung tung mỗi lần vẽ lại. */
function seeded(seed) {
  let state = (seed * 9301 + 49297) % 233280 || 1;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

/** Đa giác bao quanh elip; `radius(i, n)` là hệ số bán kính (1 = đúng elip). */
function ellipseOutline({ cx, cy, rx, ry }, count, radius) {
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    const r = radius(i, count, angle);
    return [cx + Math.cos(angle) * rx * r, cy + Math.sin(angle) * ry * r];
  });
  return `M${points.map(point).join("L")}Z`;
}

/** Elip trơn bằng hai cung. */
const ellipse = ({ cx, cy, rx, ry }) =>
  `M${round(cx - rx)} ${round(cy)}a${round(rx)} ${round(ry)} 0 1 0 ${round(2 * rx)} 0a${round(rx)} ${round(ry)} 0 1 0 ${round(-2 * rx)} 0Z`;

/** Đám mây: các vòng cung lồi nối nhau quanh elip. */
function cloud({ cx, cy, rx, ry }, count, bulge = 0.55) {
  const points = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });
  let d = `M${point(points[0])}`;
  points.forEach((from, i) => {
    const to = points[(i + 1) % count];
    const chord = Math.hypot(to[0] - from[0], to[1] - from[1]);
    d += `A${round(chord * bulge)} ${round(chord * bulge)} 0 0 1 ${point(to)}`;
  });
  return `${d}Z`;
}

/** Đuôi nhọn từ thân elip tới chóp ở góc dưới bên phải. */
function ellipseTail({ cx, cy, rx, ry }, tip, spread = [0.95, 1.3]) {
  const at = (angle) => [cx + Math.cos(angle) * rx * 0.96, cy + Math.sin(angle) * ry * 0.96];
  const a = at(spread[0]);
  const b = at(spread[1]);
  const bend = [(a[0] + tip[0]) / 2 + 6, (a[1] + tip[1]) / 2 - 2];
  return `M${point(a)}Q${point(bend)} ${point(tip)}Q${point([(b[0] + tip[0]) / 2, (b[1] + tip[1]) / 2 - 4])} ${point(b)}Z`;
}

// Thân elip của từng sắc thái: khoảng lùi so với mép khung (insetX, insetY, phải khớp bubbleShape bên dưới) và
// tỷ lệ bán kính nhỏ nhất của viền (gai, sóng, cung mây lõm vào trong elip bao nhiêu). tech là khung chữ nhật.
const ELLIPSE_FIT = {
  basic: [3, 3, 0.97],
  whisper: [3, 3, 0.97],
  think: [10, 9, 0.97],
  shout: [8, 8, 0.97],
  roar: [12, 11, 0.93],
  blast: [22, 16, 0.86],
  spooky: [10, 9, 0.94],
  dream: [8, 8, 0.97],
};
// Khoảng thở giữa chữ và nét viền (px), cộng thêm cho nửa chiều rộng / cao của khối chữ
const BREATH = 6;

/**
 * Khung bong bóng bao trọn một khối chữ cw × ch: { w, h, pad: [trên, phải, dưới, trái] }.
 * Elip đi qua bốn góc khối chữ cần bán kính a·kx, b·ky với 1/kx² + 1/ky² = 1. Chọn kx / ky = ∛(b / a) để tổng lề
 * thêm vào ít nhất: dòng chữ dài, thấp thì elip gần như chỉ phình theo chiều cao, khối chữ vuông thì phình đều.
 * Chỉ phụ thuộc kích thước chữ (không phụ thuộc lề), nên đo một lần là ổn định, không vòng lặp đo lại.
 */
export function bubbleFrame(kind, contentWidth, contentHeight) {
  const cw = Math.max(1, contentWidth);
  const ch = Math.max(1, contentHeight);
  const fit = ELLIPSE_FIT[kind] || (kind === "tech" ? null : ELLIPSE_FIT.basic);
  let w;
  let h;
  if (!fit) {
    w = cw + 52;
    h = ch + 28;
  } else {
    const [insetX, insetY, inner] = fit;
    const a = cw / 2 + BREATH;
    const b = ch / 2 + BREATH;
    const ratio = Math.cbrt(b / a);
    const ky = Math.sqrt(1 + 1 / (ratio * ratio));
    const kx = ratio * ky;
    w = 2 * ((a * kx) / inner + insetX);
    h = 2 * ((b * ky) / inner + insetY);
  }
  w = Math.ceil(Math.max(80, w));
  h = Math.ceil(Math.max(48, h));
  const padX = (w - cw) / 2;
  const padY = (h - ch) / 2;
  return { w, h, pad: [padY, padX, padY, padX] };
}

/**
 * Hình của một bong bóng trong khung width × height (lấy từ bubbleFrame): { viewBox, body, tail, dots, extras }.
 * `body`, `tail`: path chung một màu (vẽ viền trước, phủ nền sau để chỗ nối không lộ nét);
 * `dots`: các vòng tròn suy nghĩ; `extras`: chi tiết trang trí ({ d, part }).
 */
export function bubbleShape(kind, width, height, seed = 1) {
  const w = Math.max(80, width);
  const h = Math.max(48, height);
  const tip = [w * 0.86, h + TAIL - 2];
  const random = seeded(seed + w + h);
  const base = { cx: w / 2, cy: h / 2, rx: w / 2 - 3, ry: h / 2 - 3 };
  const shape = { viewBox: `0 0 ${round(w)} ${round(h + TAIL)}`, tail: "", dots: [], extras: [] };

  switch (kind) {
    case "think": {
      const body = { ...base, rx: w / 2 - 10, ry: h / 2 - 9 };
      shape.body = cloud(body, Math.max(10, Math.round(w / 26)), 0.62);
      shape.dots = [
        [w * 0.8, h + 2, 6],
        [w * 0.86, h + 12, 4],
        [w * 0.9, h + 20, 2.6],
      ];
      break;
    }
    case "whisper": {
      shape.body = ellipse(base);
      shape.tail = ellipseTail(base, tip);
      break;
    }
    case "shout": {
      // Elip có vài cụm gai nhỏ ở mép trên và hai bên, mép dưới phồng như khói
      const body = { ...base, rx: w / 2 - 8, ry: h / 2 - 8 };
      shape.body = ellipseOutline(body, 64, (i) => {
        const spike = i % 4 === 0 && random() > 0.35 ? 1.1 + random() * 0.1 : 1;
        return spike;
      });
      shape.tail = ellipseTail(body, tip);
      break;
    }
    case "roar": {
      // Gai vừa khắp viền
      const body = { ...base, rx: w / 2 - 12, ry: h / 2 - 11 };
      shape.body = ellipseOutline(body, 44, (i) => (i % 2 ? 0.93 : 1.13 + random() * 0.08));
      shape.tail = ellipseTail(body, tip, [0.9, 1.15]);
      break;
    }
    case "blast": {
      // Vụ nổ: gai dài, không đều
      const body = { ...base, rx: w / 2 - 22, ry: h / 2 - 16 };
      shape.body = ellipseOutline(body, 30, (i) => (i % 2 ? 0.86 : 1.25 + random() * 0.32));
      shape.extras = [{ part: "burst", d: `M${point([w * 0.78, h * 0.86])}L${point(tip)}L${point([w * 0.7, h * 0.92])}Z` }];
      break;
    }
    case "spooky": {
      // Viền lượn sóng ma mị, giọt chảy ở đáy, hai bóng ma nhỏ ở hai góc trên
      const body = { ...base, rx: w / 2 - 10, ry: h / 2 - 9 };
      shape.body = ellipseOutline(body, 72, (i, n, angle) => {
        const drip = Math.sin(angle) > 0.75 && i % 6 === 0 ? 1.12 : 1;
        return (1 + Math.sin(i * 1.7) * 0.035 + Math.sin(i * 0.6) * 0.02) * drip;
      });
      shape.tail = `M${point([w * 0.74, h - 8])}C${point([w * 0.8, h + 6])} ${point([w * 0.9, h + 2])} ${point(tip)}C${point([w * 0.84, h + 8])} ${point([w * 0.8, h + 6])} ${point([w * 0.82, h - 10])}Z`;
      const ghost = (x, y, r) => ({
        part: "ghost",
        d: `M${round(x - r)} ${round(y + r)}V${round(y)}a${r} ${r} 0 0 1 ${2 * r} 0V${round(y + r)}l-${r / 2} -3-${r / 2} 3-${r / 2} -3Z`,
      });
      const eyes = (x, y, r) => ({
        part: "ghost-eye",
        d: `M${round(x - r * 0.45)} ${round(y)}h1.6v2h-1.6ZM${round(x + r * 0.2)} ${round(y)}h1.6v2h-1.6Z`,
      });
      shape.extras = [ghost(18, 10, 7), eyes(18, 9, 7), ghost(w - 20, 12, 6), eyes(w - 20, 11, 6)];
      break;
    }
    case "tech": {
      // Khung kỹ thuật số góc cạnh, hai tai bậc thang hai bên như mẫu CÔNG NGHỆ
      const s = 8;
      shape.body = [
        `M${s} 4`,
        `L${w - 14} 2`,
        `L${w - 12} ${h * 0.28}`,
        `L${w - 2} ${h * 0.3}`,
        `L${w - 4} ${h * 0.72}`,
        `L${w - 14} ${h * 0.74}`,
        `L${w - 12} ${h - 3}`,
        `L${w * 0.82} ${h - 3}`,
        `L${point(tip)}`,
        `L${w * 0.72} ${h - 3}`,
        `L10 ${h - 5}`,
        `L12 ${h * 0.72}`,
        `L2 ${h * 0.7}`,
        `L4 ${h * 0.3}`,
        `L14 ${h * 0.28}`,
        "Z",
      ].join("");
      shape.extras = [{ part: "scan", d: `M18 ${h - 9}H${w * 0.42}M${w * 0.5} 9H${w - 26}` }];
      break;
    }
    case "dream": {
      const body = { ...base, rx: w / 2 - 8, ry: h / 2 - 8 };
      shape.body = cloud(body, Math.max(8, Math.round(w / 34)), 0.7);
      shape.tail = ellipseTail(body, tip, [1.05, 1.35]);
      shape.extras = [{ part: "zzz", d: "" }];
      break;
    }
    default: {
      shape.body = ellipse(base);
      shape.tail = ellipseTail(base, tip);
    }
  }
  return shape;
}
