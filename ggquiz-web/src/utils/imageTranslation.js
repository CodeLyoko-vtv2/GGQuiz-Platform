// Chuẩn bị ảnh để dịch và vẽ bản dịch đè lên đúng chỗ chữ gốc (giống Google Dịch).

const OUTPUT_MAX_EDGE = 2400;
const UPLOAD_MAX_EDGE = 2048;
const FONT_STACK = '"Segoe UI", "Noto Sans", Roboto, "Helvetica Neue", Arial, sans-serif';
const RTL_LANGS = new Set(["ar", "he", "fa", "ur"]);
// Chữ viết không có dấu cách giữa các từ: phải tách từ để xuống dòng
const NO_SPACE_SCRIPTS =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
// Điểm ảnh lệch màu nền quá mức này được coi là nét chữ (hoặc hình vẽ)
const INK_DISTANCE = 45;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function drawScaled(source, width, height, maxEdge) {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  // Nền trắng cho ảnh trong suốt, nếu không khi lưu JPEG sẽ thành nền đen
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Đọc tệp ảnh (đã xoay đúng chiều EXIF): canvas để vẽ kết quả, `url` để hiện ảnh gốc và
 * `data` là bản JPEG base64 gửi đi dịch.
 */
export async function prepareImage(file) {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = drawScaled(bitmap, bitmap.width, bitmap.height, OUTPUT_MAX_EDGE);
    const upload = drawScaled(canvas, canvas.width, canvas.height, UPLOAD_MAX_EDGE);
    const outputType = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
    return {
      canvas,
      url: canvas.toDataURL(outputType, 0.92),
      data: upload.toDataURL("image/jpeg", 0.9).split(",")[1],
      mimeType: "image/jpeg",
      outputType,
    };
  } finally {
    bitmap.close();
  }
}

function toRect(box, width, height) {
  const x0 = clamp(Math.floor(box.x * width), 0, width - 1);
  const y0 = clamp(Math.floor(box.y * height), 0, height - 1);
  const x1 = clamp(Math.ceil((box.x + box.width) * width), x0 + 1, width);
  const y1 = clamp(Math.ceil((box.y + box.height) * height), y0 + 1, height);
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

const distance = (data, index, color) =>
  Math.hypot(data[index] - color[0], data[index + 1] - color[1], data[index + 2] - color[2]);

/** Giải hệ 3x3 bằng khử Gauss; null nếu suy biến. */
function solve3(matrix, vector) {
  const rows = matrix.map((row, i) => [...row, vector[i]]);
  for (let col = 0; col < 3; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < 3; r += 1) {
      if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    }
    if (Math.abs(rows[pivot][col]) < 1e-6) return null;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let r = 0; r < 3; r += 1) {
      if (r === col) continue;
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c < 4; c += 1) rows[r][c] -= factor * rows[col][c];
    }
  }
  return rows.map((row, i) => row[3] / row[i]);
}

/** Màu xuất hiện nhiều nhất trong các điểm đã cho. */
function dominantColor(data, samples) {
  const bins = new Map();
  let top = null;
  for (const [, , i] of samples) {
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const bin = bins.get(key) || [0, 0, 0, 0];
    bin[0] += 1;
    bin[1] += data[i];
    bin[2] += data[i + 1];
    bin[3] += data[i + 2];
    bins.set(key, bin);
    if (!top || bin[0] > top[0]) top = bin;
  }
  return top ? [top[1] / top[0], top[2] / top[0], top[3] / top[0]] : null;
}

const share = (samples, test) => (samples.length ? samples.filter(test).length / samples.length : 0);

/**
 * Ước lượng nền của khung chữ bằng mặt phẳng màu (nền trơn hoặc chuyển màu đều đặn),
 * lấy mẫu trong khung và `margin` điểm xung quanh. `clean` sai nghĩa là nền phức tạp (ảnh
 * chụp, hoa văn), không tách được nét chữ.
 */
function fitBackground(data, width, height, rect, margin) {
  const x0 = Math.max(0, rect.x0 - margin);
  const y0 = Math.max(0, rect.y0 - margin);
  const x1 = Math.min(width, rect.x1 + margin);
  const y1 = Math.min(height, rect.y1 + margin);
  const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 20000)));
  const inside = [];
  const ring = [];
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step) {
      const sample = [x - rect.x0, y - rect.y0, (y * width + x) * 4];
      (x < rect.x0 || x >= rect.x1 || y < rect.y0 || y >= rect.y1 ? ring : inside).push(sample);
    }
  }
  const samples = inside.concat(ring);

  // Màu bao quanh khung thường là nền, kể cả khi nét chữ đậm chiếm hơn nửa khung. Nếu màu
  // đó hầu như không có trong khung (khung trùng mép nút) thì lấy màu chủ đạo bên trong.
  const around = dominantColor(data, ring);
  const base =
    around && share(inside, ([, , i]) => distance(data, i, around) <= INK_DISTANCE) >= 0.2
      ? around
      : dominantColor(data, inside);

  // coef[kênh] = [mức nền, độ dốc ngang, độ dốc dọc]
  let coef = base.map((value) => [value, 0, 0]);
  const colorAt = (x, y) =>
    coef.map((c) => clamp(c[0] + c[1] * (x - rect.x0) + c[2] * (y - rect.y0), 0, 255));
  const matches = ([dx, dy, i], tolerance) =>
    distance(data, i, colorAt(rect.x0 + dx, rect.y0 + dy)) <= tolerance;

  // Siết dần để bóng đổ, viền mờ không kéo lệch màu nền
  for (const tolerance of [70, 40, 22, 14]) {
    const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const v = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const sample of samples) {
      if (!matches(sample, tolerance)) continue;
      const [dx, dy, i] = sample;
      const basis = [1, dx, dy];
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 3; c += 1) m[r][c] += basis[r] * basis[c];
        for (let channel = 0; channel < 3; channel += 1) v[channel][r] += basis[r] * data[i + channel];
      }
    }
    const next = v.map((vector) => solve3(m, vector));
    if (next.every(Boolean)) coef = next;
  }

  const fits = (sample) => matches(sample, INK_DISTANCE);
  const filled = share(inside, fits);
  const ringFits = share(ring, fits);
  // Vành ngoài khung mà lổn nhổn (ảnh chụp, hoa văn) thì các mảng màu sẽ bị nhận nhầm là nét chữ.
  // Khung phủ gần hết ảnh thì không có vành để kiểm tra.
  const calm = ring.length < 50 || ringFits >= 0.65;
  // Chữ đậm, to: trong khung ít nền nhưng viền ngoài vẫn trơn
  return { colorAt, clean: calm && (filled >= 0.45 || (filled >= 0.2 && ringFits >= 0.7)) };
}

const contains = (rect, x, y) => x >= rect.x0 && x <= rect.x1 && y >= rect.y0 && y <= rect.y1;

/**
 * Tách nét chữ khỏi các hình vẽ khác trong vùng quanh khung. Đường kẻ bảng, viền nút,
 * hình lớn được giữ lại; chỉ nét chữ của khối này mới bị xóa. Khung của Gemini hay lệch
 * vài điểm ảnh nên phải xét rộng hơn khung.
 */
function findInk(data, width, height, rect, background, lineHeight, others, wideChars) {
  const padX = clamp(Math.round(lineHeight * (wideChars ? 1 : 0.5)), 3, 90);
  const padY = clamp(Math.round(lineHeight * 0.35), 2, 40);
  const x0 = Math.max(0, rect.x0 - padX);
  const y0 = Math.max(0, rect.y0 - padY);
  const w = Math.min(width, rect.x1 + padX) - x0;
  const h = Math.min(height, rect.y1 + padY) - y0;
  // Dấu câu chữ Hán, Nhật rộng cả một ô và hay bị Gemini để ngoài khung
  const reachX = lineHeight * (wideChars ? 0.85 : 0.35);
  const reachY = lineHeight * 0.2;

  // 0: nền, 1: chưa xét, 2: nét chữ, 3: hình vẽ giữ nguyên
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = ((y + y0) * width + x + x0) * 4;
      if (distance(data, i, background.colorAt(x + x0, y + y0)) > INK_DISTANCE) mask[y * w + x] = 1;
    }
  }

  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  const members = [];

  for (let start = 0; start < mask.length; start += 1) {
    if (mask[start] !== 1 || visited[start]) continue;
    let size = 0;
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    members.length = 0;
    visited[start] = 1;
    stack[size++] = start;
    while (size) {
      const p = stack[--size];
      members.push(p);
      const px = p % w;
      const py = (p - px) / w;
      minX = Math.min(minX, px);
      maxX = Math.max(maxX, px);
      minY = Math.min(minY, py);
      maxY = Math.max(maxY, py);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = px + dx;
          const ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (mask[n] === 1 && !visited[n]) {
            visited[n] = 1;
            stack[size++] = n;
          }
        }
      }
    }

    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;
    // Chạm mép vùng xét (không phải mép ảnh) nghĩa là còn kéo dài ra ngoài
    const spillsSides = (minX === 0 && x0 > 0) || (maxX === w - 1 && x0 + w < width);
    const spillsEnds = (minY === 0 && y0 > 0) || (maxY === h - 1 && y0 + h < height);
    const centerX = x0 + (minX + maxX) / 2;
    const centerY = y0 + (minY + maxY) / 2;
    const owned =
      centerX >= rect.x0 - reachX &&
      centerX <= rect.x1 + reachX &&
      centerY >= rect.y0 - reachY &&
      centerY <= rect.y1 + reachY &&
      (contains(rect, centerX, centerY) || !others.some((other) => contains(other, centerX, centerY)));
    const small = cw <= lineHeight * 1.5 && ch <= lineHeight * 1.2;
    const structure =
      !owned ||
      ch > Math.max(12, lineHeight * 1.4) ||
      (spillsSides && !small) ||
      (spillsEnds && ch > lineHeight * 1.3) ||
      // Khung viền thưa nét bao quanh chữ (ô bảng, hộp)
      (cw >= rect.w * 0.9 && cw > lineHeight * 2 && ch >= lineHeight * 0.8 && members.length < cw * ch * 0.15);
    for (const p of members) mask[p] = structure ? 3 : 2;
  }

  return { mask, x0, y0, w, h };
}

/** Các dòng chữ trong khung: [{ top, bottom, left, right, baseline }] theo tọa độ ảnh. */
function findLines(ink, lineHeight) {
  const lines = [];
  // Khe rất hẹp giữa hai hàng là khoảng giữa dấu và chữ cái, không phải sang dòng mới
  const gap = Math.max(1, Math.round(lineHeight * 0.12));
  for (let y = 0; y < ink.h; y += 1) {
    let left = -1;
    let right = -1;
    let count = 0;
    for (let x = 0; x < ink.w; x += 1) {
      if (ink.mask[y * ink.w + x] !== 2) continue;
      if (left < 0) left = x;
      right = x;
      count += 1;
    }
    if (!count) continue;
    const row = { top: ink.y0 + y, bottom: ink.y0 + y + 1, left: ink.x0 + left, right: ink.x0 + right + 1 };
    const last = lines[lines.length - 1];
    if (last && row.top - last.bottom <= gap) {
      last.bottom = row.bottom;
      last.left = Math.min(last.left, row.left);
      last.right = Math.max(last.right, row.right);
      last.rows.push([row.bottom, count]);
    } else {
      lines.push({ ...row, rows: [[row.bottom, count]] });
    }
  }

  const tallest = Math.max(0, ...lines.map((line) => line.bottom - line.top));
  return lines
    .filter((line) => line.bottom - line.top >= tallest * 0.35)
    .map(({ rows, ...line }) => {
      // Đường chân chữ: hàng thấp nhất còn nhiều nét (dưới nó chỉ còn đuôi g, y, p...)
      const peak = Math.max(...rows.map(([, count]) => count));
      const [baseline] = rows.findLast(([, count]) => count >= peak * 0.4);
      return { ...line, baseline };
    });
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const spread = (values) => Math.max(...values) - Math.min(...values);

/** Canh lề theo vị trí thật của các dòng; Gemini hay báo "left" cho đoạn canh giữa. */
function detectAlign(lines, rect, fallback) {
  if (lines.length < 2) return fallback;
  const tolerance = rect.w * 0.035 + 2;
  if (spread(lines.map((line) => line.left)) <= tolerance) return "left";
  if (spread(lines.map((line) => (line.left + line.right) / 2)) <= tolerance) return "center";
  if (spread(lines.map((line) => line.right)) <= tolerance) return "right";
  return fallback;
}

/** Chiều cao nét chữ so với cỡ chữ, tùy chữ gốc có nét vươn lên hay thả xuống không. */
function inkHeightRatio(text) {
  if (NO_SPACE_SCRIPTS.test(text)) return 0.92;
  const tall = /[\p{Lu}\p{N}bdfhklt]/u.test(text) || !/\p{Ll}/u.test(text);
  const deep = /[gjpqy]/.test(text);
  return (tall ? 0.74 : 0.55) + (deep ? 0.2 : 0);
}

const luminance = (color) => {
  const [r, g, b] = color.map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

const readableOn = (color) => (luminance(color) > 0.35 ? [17, 17, 17] : [255, 255, 255]);

/**
 * Màu chữ gốc: cụm màu chiếm nhiều nhất trong các nét lệch nền rõ (viền khử răng cưa và
 * bóng đổ trải ra nhiều sắc độ nên không thắng được màu thật của chữ).
 */
function textColor(data, width, ink, background) {
  const pixels = [];
  let farthest = 0;
  for (let p = 0; p < ink.mask.length; p += 1) {
    if (ink.mask[p] !== 2) continue;
    const x = ink.x0 + (p % ink.w);
    const y = ink.y0 + Math.floor(p / ink.w);
    const i = (y * width + x) * 4;
    const d = distance(data, i, background.colorAt(x, y));
    farthest = Math.max(farthest, d);
    pixels.push([d, i]);
  }
  const bins = new Map();
  let top = null;
  for (const [d, i] of pixels) {
    if (d < farthest * 0.5) continue;
    const key = ((data[i] >> 5) << 6) | ((data[i + 1] >> 5) << 3) | (data[i + 2] >> 5);
    const bin = bins.get(key) || { weight: 0, count: 0, sum: [0, 0, 0] };
    bin.weight += d;
    bin.count += 1;
    for (let c = 0; c < 3; c += 1) bin.sum[c] += data[i + c];
    bins.set(key, bin);
    if (!top || bin.weight > top.weight) top = bin;
  }
  return top ? top.sum.map((value) => Math.round(value / top.count)) : null;
}

function setPixel(data, width, x, y, color) {
  const i = (y * width + x) * 4;
  data[i] = color[0];
  data[i + 1] = color[1];
  data[i + 2] = color[2];
  data[i + 3] = 255;
}

/**
 * Nền trơn: chỉ tô lại nét chữ, nới thêm `radius` điểm cho hết viền mờ, rồi lan tiếp
 * (tối đa bấy nhiêu nữa) theo những điểm còn lệch nền như bóng đổ.
 */
function eraseInk(source, output, width, ink, background, radius) {
  const { mask, x0, y0, w, h } = ink;
  const seen = new Uint8Array(w * h);
  let frontier = [];
  const paint = (p) => {
    const x = x0 + (p % w);
    const y = y0 + Math.floor(p / w);
    seen[p] = 1;
    setPixel(output, width, x, y, background.colorAt(x, y));
    frontier.push(p);
  };
  for (let p = 0; p < mask.length; p += 1) if (mask[p] === 2) paint(p);

  for (let step = 1; step <= radius * 2 && frontier.length; step += 1) {
    const current = frontier;
    frontier = [];
    for (const p of current) {
      const px = p % w;
      const py = Math.floor(p / w);
      for (let y = Math.max(0, py - 1); y <= Math.min(h - 1, py + 1); y += 1) {
        for (let x = Math.max(0, px - 1); x <= Math.min(w - 1, px + 1); x += 1) {
          const n = y * w + x;
          if (seen[n] || mask[n] === 3) continue;
          const i = ((y0 + y) * width + x0 + x) * 4;
          if (step > radius && distance(source, i, background.colorAt(x0 + x, y0 + y)) <= 10) continue;
          paint(n);
        }
      }
    }
  }
}

/** Nền phức tạp: vá cả khung bằng màu chuyển dần từ bốn cạnh bao quanh. */
function eraseArea(source, output, width, height, rect) {
  const grow = clamp(Math.round(rect.h * 0.04), 1, 6);
  const x0 = Math.max(0, rect.x0 - grow);
  const y0 = Math.max(0, rect.y0 - grow);
  const x1 = Math.min(width, rect.x1 + grow);
  const y1 = Math.min(height, rect.y1 + grow);

  // Làm mượt dọc theo cạnh để không thành các vệt sọc
  const edge = (length, at) =>
    Array.from({ length }, (_, index) => {
      const sum = [0, 0, 0];
      let count = 0;
      for (let k = Math.max(0, index - 4); k <= Math.min(length - 1, index + 4); k += 1) {
        const [x, y] = at(k);
        const i = (y * width + x) * 4;
        sum[0] += source[i];
        sum[1] += source[i + 1];
        sum[2] += source[i + 2];
        count += 1;
      }
      return sum.map((value) => value / count);
    });

  const sides = {
    top: y0 > 0 ? edge(x1 - x0, (k) => [x0 + k, y0 - 1]) : null,
    bottom: y1 < height ? edge(x1 - x0, (k) => [x0 + k, y1]) : null,
    left: x0 > 0 ? edge(y1 - y0, (k) => [x0 - 1, y0 + k]) : null,
    right: x1 < width ? edge(y1 - y0, (k) => [x1, y0 + k]) : null,
  };

  const average = [0, 0, 0];
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const color = [0, 0, 0];
      let total = 0;
      const mix = (sample, gapSize) => {
        if (!sample) return;
        const weight = 1 / (gapSize * gapSize);
        for (let c = 0; c < 3; c += 1) color[c] += sample[c] * weight;
        total += weight;
      };
      mix(sides.top?.[x - x0], y - y0 + 1);
      mix(sides.bottom?.[x - x0], y1 - y);
      mix(sides.left?.[y - y0], x - x0 + 1);
      mix(sides.right?.[y - y0], x1 - x);
      const filled = total ? color.map((value) => value / total) : [255, 255, 255];
      for (let c = 0; c < 3; c += 1) average[c] += filled[c];
      setPixel(output, width, x, y, filled);
    }
  }
  const area = (x1 - x0) * (y1 - y0);
  return average.map((value) => value / area);
}

/** Nới khung sang vùng nền trống bên cạnh, vì bản dịch thường dài hơn chữ gốc. */
function roomAround(data, width, height, rect, background, others, align, ink, lineHeight) {
  // Nét chữ của chính khối này sắp bị xóa nên không tính là vật cản
  const own = (x, y) =>
    x >= ink.x0 && y >= ink.y0 && x < ink.x0 + ink.w && y < ink.y0 + ink.h &&
    ink.mask[(y - ink.y0) * ink.w + x - ink.x0] === 2;
  const free = (x0, y0, x1, y1) => {
    if (x0 < 0 || y0 < 0 || x1 > width || y1 > height) return false;
    if (others.some((o) => x0 < o.x1 && x1 > o.x0 && y0 < o.y1 && y1 > o.y0)) return false;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        if (own(x, y)) continue;
        if (distance(data, (y * width + x) * 4, background.colorAt(x, y)) > INK_DISTANCE) return false;
      }
    }
    return true;
  };

  const margin = Math.round(width * 0.02);
  const limit = Math.round(rect.w * 0.9);
  let left = 0;
  let right = 0;
  while (right < limit && rect.x1 + right < width - margin && free(rect.x1 + right, rect.y0, rect.x1 + right + 1, rect.y1)) right += 1;
  while (left < limit && rect.x0 - left > margin && free(rect.x0 - left - 1, rect.y0, rect.x0 - left, rect.y1)) left += 1;
  // Chừa một khoảng đệm để chữ mới không dính vào thứ đã chặn đà nới
  const gutter = clamp(Math.round(lineHeight * 0.5), 4, 24);
  left = Math.max(0, left - gutter);
  right = Math.max(0, right - gutter);
  if (align === "center") left = right = Math.min(left, right);
  else if (align === "right") right = 0;
  else left = 0;

  const x0 = rect.x0 - left;
  const x1 = rect.x1 + right;
  let down = 0;
  while (down < rect.h * 0.8 && free(x0, rect.y1 + down, x1, rect.y1 + down + 1)) down += 1;
  down = Math.max(0, down - gutter);
  return { x0, x1, y0: rect.y0, y1: rect.y1 + down, w: x1 - x0, h: rect.h + down };
}

function widen(rect, width, align) {
  const extra = rect.w * 0.35;
  const left = align === "right" ? extra : align === "center" ? extra / 2 : 0;
  const x0 = Math.max(0, rect.x0 - left);
  const x1 = Math.min(width, rect.x1 + extra - left);
  return { ...rect, x0, x1, w: x1 - x0 };
}

function tokenize(text) {
  if (!NO_SPACE_SCRIPTS.test(text) || typeof Intl.Segmenter !== "function") {
    return text.split(/(\s+)/).filter(Boolean);
  }
  const tokens = [];
  for (const { segment, isWordLike } of new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)) {
    const last = tokens[tokens.length - 1];
    // Dấu câu đi cùng chữ đứng trước, không được rơi xuống đầu dòng
    if (!isWordLike && !/^\s+$/.test(segment) && last && !/\s$/.test(last)) {
      tokens[tokens.length - 1] += segment;
    } else {
      tokens.push(segment);
    }
  }
  return tokens;
}

/** Chia chữ thành các dòng vừa `maxWidth`; null nếu có từ quá dài mà không được bẻ từ. */
function wrapText(context, text, maxWidth, breakWords) {
  const lines = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (let token of tokenize(paragraph)) {
      if (context.measureText((line + token).trimEnd()).width <= maxWidth) {
        line += token;
        continue;
      }
      if (line.trim()) lines.push(line.trimEnd());
      line = "";
      if (/^\s+$/.test(token)) continue;
      while (context.measureText(token).width > maxWidth) {
        if (!breakWords) return null;
        const chars = Array.from(token);
        let count = 1;
        while (count < chars.length && context.measureText(chars.slice(0, count + 1).join("")).width <= maxWidth) count += 1;
        lines.push(chars.slice(0, count).join(""));
        token = chars.slice(count).join("");
      }
      line = token;
    }
    if (line.trim()) lines.push(line.trimEnd());
  }
  return lines;
}

/**
 * Cỡ chữ lớn nhất (không quá cỡ gốc) để bản dịch nằm gọn trong khung. Ưu tiên giãn dòng
 * như bản gốc, chỉ ép khít lại khi nhờ vậy chữ được to hơn.
 */
function fitText(context, text, box, plan, minSize) {
  let best = null;
  for (const ratio of new Set([plan.pitchRatio, Math.min(plan.pitchRatio, 1.28)])) {
    for (let size = Math.max(plan.size, minSize); ; size = Math.max(minSize, size * 0.94)) {
      context.font = `${plan.weight} ${size}px ${FONT_STACK}`;
      const last = size <= minSize;
      const lines = wrapText(context, text, box.w, last);
      const height = lines ? (lines.length - 1) * size * ratio + size : Infinity;
      // Một dòng được lố chút vì cỡ chữ ước từ nét; nhiều dòng thì không để tràn đáy
      const limit = lines?.length === 1 ? box.h * 1.15 + 2 : box.h + size * 0.2 + 2;
      if (lines && (height <= limit || last)) {
        if (!best || size > best.size) best = { size, lines, pitch: size * ratio };
        break;
      }
    }
  }
  return best;
}

const linePitch = (lines) => median(lines.slice(1).map((line, i) => line.top - lines[i].top));

/** Xóa chữ gốc của một khối (trên `output`) và trả về cách vẽ bản dịch vào đó. */
function prepareBlock(source, output, width, height, block, box, others) {
  let rect = box;
  const roughLine = rect.h / block.lines;
  const background = fitBackground(source, width, height, rect, clamp(Math.round(roughLine * 0.5), 3, 60));
  const wideChars = NO_SPACE_SCRIPTS.test(block.text);
  let lines = [];
  let ink = null;
  let color = null;
  let patch = null;

  if (background.clean) {
    ink = findInk(source, width, height, rect, background, roughLine, others, wideChars);
    lines = findLines(ink, roughLine);
    // Khung của Gemini đôi khi thiếu hẳn một phần: còn thiếu dòng, hoặc nét chữ bị cắt ngang
    // ở mép vùng xét (khung hay bám theo dòng ngắn nhất nên hụt cuối dòng dài), thì nới khung
    // rồi tách lại
    for (let attempt = 0; attempt < 3 && lines.length; attempt += 1) {
      const cutTop = ink.y0 > 0 && lines[0].top <= ink.y0;
      const cutBottom = ink.y0 + ink.h < height && lines.at(-1).bottom >= ink.y0 + ink.h;
      const cutLeft = ink.x0 > 0 && lines.some((line) => line.left <= ink.x0);
      const cutRight = ink.x0 + ink.w < width && lines.some((line) => line.right >= ink.x0 + ink.w);
      const missing = Math.max(0, block.lines - lines.length);
      if (!cutTop && !cutBottom && !cutLeft && !cutRight && !missing) break;

      const step = lines.length > 1 ? linePitch(lines) : roughLine * 1.3;
      const y0 = Math.max(0, Math.round(rect.y0 - (cutTop ? step / 2 : 0)));
      const y1 = Math.min(height, Math.round(rect.y1 + step * Math.max(missing, cutBottom ? 0.5 : 0)));
      // Nới ngang nhưng không lấn vào khối chữ bên cạnh (nét chữ của khối đó phải được giữ nguyên)
      const beside = others.filter((other) => other.y0 < rect.y1 && other.y1 > rect.y0);
      const wallRight = Math.min(width, ...beside.filter((other) => other.x0 >= rect.x1 - 1).map((other) => other.x0));
      const wallLeft = Math.max(0, ...beside.filter((other) => other.x1 <= rect.x0 + 1).map((other) => other.x1));
      const x0 = cutLeft ? Math.min(rect.x0, Math.max(wallLeft, Math.round(rect.x0 - roughLine * 1.5))) : rect.x0;
      const x1 = cutRight ? Math.max(rect.x1, Math.min(wallRight, Math.round(rect.x1 + roughLine * 1.5))) : rect.x1;
      if (x0 === rect.x0 && x1 === rect.x1 && y0 === rect.y0 && y1 === rect.y1) break;
      const grown = { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
      const nextInk = findInk(source, width, height, grown, background, roughLine, others, wideChars);
      const nextLines = findLines(nextInk, roughLine);
      if (!nextLines.length || nextLines.length > block.lines + 1) break;
      rect = grown;
      ink = nextInk;
      lines = nextLines;
    }
    color = textColor(source, width, ink, background);
  }

  if (ink && lines.length && color) {
    eraseInk(source, output, width, ink, background, clamp(Math.round(roughLine * 0.12), 2, 10));
    patch = background.colorAt((rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2);
    // Chỉ đổi màu khi đo ra gần như trùng nền (đo hỏng)
    if (contrast(color, patch) < 1.5) color = readableOn(patch);
  } else {
    lines = [];
    patch = eraseArea(source, output, width, height, rect);
    color = readableOn(patch);
  }

  const lineCount = lines.length || block.lines;
  const inkHeight = lines.length ? median(lines.map((line) => line.bottom - line.top)) : 0;
  const size = clamp(
    inkHeight ? inkHeight / inkHeightRatio(block.text) : (rect.h / lineCount) * (lineCount === 1 ? 0.8 : 0.72),
    1,
    rect.h * 1.1
  );
  const pitch = lines.length > 1 ? linePitch(lines) : size * 1.28;
  const align = detectAlign(lines, rect, block.align);

  return {
    text: block.translation,
    rect,
    align,
    color,
    size,
    pitchRatio: clamp(pitch / size, 1.15, 1.9),
    weight: block.bold ? 700 : 400,
    multiline: lineCount > 1,
    // Đường chân chữ của dòng đầu; không đo được thì ước lượng từ khung
    baseline: lines.length
      ? lines[0].baseline
      : lineCount > 1
        ? rect.y0 + size
        : (rect.y0 + rect.y1) / 2 + size * 0.36,
    // Nền trơn: nới vào chỗ trống. Ảnh chụp: không dò được chỗ trống nên chỉ nới ngang một chút
    room: lines.length
      ? roomAround(source, width, height, rect, background, others, align, ink, rect.h / lineCount)
      : widen(rect, width, align),
  };
}

function drawBlock(context, plan, rtl, minSize) {
  let box = plan.rect;
  let fitted = fitText(context, plan.text, box, plan, minSize);
  if (fitted.size < plan.size * 0.96) {
    const wider = fitText(context, plan.text, plan.room, plan, minSize);
    if (wider.size > fitted.size) {
      box = plan.room;
      fitted = wider;
    }
  }

  const { size, lines, pitch } = fitted;
  const x = plan.align === "center" ? (box.x0 + box.x1) / 2 : plan.align === "right" ? box.x1 : box.x0;
  // Đoạn nhiều dòng giữ mép trên của bản gốc; nhãn một dòng giữ nguyên tâm
  const shrunk = plan.size - size;
  const firstY = plan.multiline
    ? plan.baseline - shrunk * 0.72
    : plan.baseline - shrunk * 0.36 - ((lines.length - 1) * pitch) / 2;

  context.font = `${plan.weight} ${size}px ${FONT_STACK}`;
  context.fillStyle = `rgb(${plan.color.map(Math.round).join(",")})`;
  context.textAlign = plan.align;
  context.textBaseline = "alphabetic";
  context.direction = rtl ? "rtl" : "ltr";
  lines.forEach((line, index) => context.fillText(line, x, firstY + index * pitch, box.w * 1.04));
}

const simplify = (value) => String(value || "").toLowerCase().replace(/\s+/g, " ").trim();

/** Canvas mới: ảnh gốc, chữ cũ được xóa và bản dịch vẽ vào đúng chỗ. */
export function renderTranslatedImage(source, blocks, targetLang) {
  const { width, height } = source;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(source, 0, 0);
  const original = context.getImageData(0, 0, width, height);
  const output = context.getImageData(0, 0, width, height);

  // Khối giữ nguyên (tên riêng, con số...) thì không đụng vào ảnh
  const changed = blocks.filter((block) => simplify(block.translation) !== simplify(block.text));
  const rects = blocks.map((block) => toRect(block.box, width, height));
  const plans = changed.map((block) => {
    const index = blocks.indexOf(block);
    const others = rects.filter((_, i) => i !== index);
    return prepareBlock(original.data, output.data, width, height, block, rects[index], others);
  });

  context.putImageData(output, 0, 0);
  // Xóa hết chữ cũ rồi mới viết chữ mới, để khối sau không xóa nhầm chữ của khối trước
  const minSize = Math.max(7, Math.min(width, height) * 0.012);
  const rtl = RTL_LANGS.has(targetLang);
  for (const plan of plans) drawBlock(context, plan, rtl, minSize);
  return canvas;
}
