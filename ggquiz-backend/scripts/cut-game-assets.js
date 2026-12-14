// Cắt ảnh nhân vật, huy chương / khung hạng, vật phẩm cửa hàng và giáp trùng từ các ảnh nguồn trong scripts/asset-sources
// thành PNG nền trong suốt cho web và admin. Xử lý điểm ảnh trên canvas của Chrome (Puppeteer).
//   node scripts/cut-game-assets.js
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

const SOURCES = path.join(__dirname, "asset-sources");
const WEB = path.join(__dirname, "..", "..", "ggquiz-web", "public");
const ADMIN = path.join(__dirname, "..", "..", "ggquiz-admin", "public");

// Ảnh lưới 810x1024: tâm của từng nhân vật (để gom các mảnh rời như dao, cầu lửa) và khung chân dung
const AGENTS = [
  { id: "jett", seed: [140, 195], head: [163, 138, 158] },
  { id: "phoenix", seed: [415, 190], head: [385, 128, 158] },
  { id: "sage", seed: [660, 190], head: [652, 140, 168] },
  { id: "cypher", seed: [170, 505], head: [180, 432, 196] },
  { id: "reyna", seed: [430, 510], head: [405, 432, 146] },
  { id: "killjoy", seed: [655, 520], head: [655, 445, 148] },
  { id: "raze", seed: [235, 840], head: [197, 790, 164] },
  { id: "omen", seed: [505, 830], head: [500, 748, 156] },
];
// Ô chữ ký của hoạ sĩ ở góc dưới bên phải: tô nền trước khi tách để không lẫn vào Omen
const SIGNATURE = [612, 698, 130, 86];

// Hai bảng khung hạng 1493x640, mỗi bảng 5 cột. Bảng thấp: khung tròn ở trên, huy chương ở dưới.
// Bảng cao: khung liền cánh, huy chương là phần cánh bên dưới vòng.
const RANK_SHEETS = [
  { file: "rank-sheet-low.webp", ranks: ["iron", "bronze", "silver", "gold", "platinum"], ringY: 243, medalTop: 386, holeLimit: 72 },
  { file: "rank-sheet-high.webp", ranks: ["emerald", "diamond", "master", "grandmaster", "challenger"], ringY: 218, holeLimit: 46 },
];
// Dấu hình sao của công cụ vẽ ở góc phải dưới hai bảng
const SHEET_MARK = [1373, 521, 30];

// Vật phẩm cửa hàng: nguồn đã trong suốt nhưng còn quầng màu và hạt nhiễu quanh vật
const ITEMS = ["incubator", "key-shard", "companion-egg", "chest-day5", "chest-day12", "chest-day21", "chest-birthday"];
const ITEM_MARK = [905, 905, 52];

const BEETLES = [
  { out: "idle", file: "zecter-angle.png", tolerance: 26 },
  { out: "cast-off", file: "zecter-castoff.png", tolerance: 30 },
  { out: "top", file: "zecter-top.png", tolerance: 40, soft: true },
  { out: "front", file: "zecter-front.png", tolerance: 24 },
];

const dataUrl = (file) => `data:image/${path.extname(file).slice(1)};base64,${fs.readFileSync(path.join(SOURCES, file)).toString("base64")}`;

function save(dir, name, url) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), Buffer.from(url.split(",")[1], "base64"));
}

// ───────────── Các hàm chạy trong trình duyệt ─────────────

function installHelpers() {
  window.load = async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  };
  window.canvasOf = (width, height) => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingQuality = "high";
    return [canvas, context];
  };
  /** Vùng nối liền từ các điểm xuất phát, qua những điểm thỏa `pass`. */
  window.flood = (width, height, starts, pass) => {
    const seen = new Uint8Array(width * height);
    const stack = [];
    const push = (i) => {
      if (!seen[i] && pass(i)) {
        seen[i] = 1;
        stack.push(i);
      }
    };
    starts.forEach(push);
    while (stack.length) {
      const i = stack.pop();
      const x = i % width;
      if (x > 0) push(i - 1);
      if (x < width - 1) push(i + 1);
      if (i >= width) push(i - width);
      if (i < width * (height - 1)) push(i + width);
    }
    return seen;
  };
  window.borderOf = (width, height) => {
    const list = [];
    for (let x = 0; x < width; x += 1) list.push(x, (height - 1) * width + x);
    for (let y = 0; y < height; y += 1) list.push(y * width, y * width + width - 1);
    return list;
  };
}

/** Tách cả ảnh lưới một lần rồi chia các mảnh cho nhân vật gần nhất. */
async function cutAgents(src, agents, signature) {
  const image = await window.load(src);
  const { width, height } = image;
  const [, context] = window.canvasOf(width, height);
  context.drawImage(image, 0, 0);
  const bg = context.getImageData(2, 2, 1, 1).data;
  context.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
  context.fillRect(...signature);
  const pixels = context.getImageData(0, 0, width, height);
  const d = pixels.data;
  const distance = (i) => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]);

  const background = window.flood(width, height, window.borderOf(width, height), (i) => distance(i) < 16);
  // Khoảng nền bị hình bao kín (giữa hai chân, trong vòng tay): đúng màu nền và đủ lớn
  const flat = (i) => !background[i] && distance(i) < 7;
  const visited = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    if (visited[i] || !flat(i)) continue;
    const region = window.flood(width, height, [i], flat);
    const members = [];
    for (let k = 0; k < region.length; k += 1) {
      if (region[k]) {
        visited[k] = 1;
        members.push(k);
      }
    }
    if (members.length > 24) members.forEach((k) => (background[k] = 1));
  }

  // Gom mảnh
  const owner = new Int8Array(width * height).fill(-1);
  const done = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    if (done[i] || background[i]) continue;
    const region = window.flood(width, height, [i], (k) => !background[k]);
    const members = [];
    let sx = 0;
    let sy = 0;
    for (let k = 0; k < region.length; k += 1) {
      if (!region[k]) continue;
      done[k] = 1;
      members.push(k);
      sx += k % width;
      sy += Math.floor(k / width);
    }
    if (members.length < 12) continue;
    const cx = sx / members.length;
    const cy = sy / members.length;
    let best = 0;
    agents.forEach((agent, index) => {
      const gap = Math.hypot(cx - agent.seed[0], cy - agent.seed[1]);
      if (gap < Math.hypot(cx - agents[best].seed[0], cy - agents[best].seed[1])) best = index;
    });
    members.forEach((k) => (owner[k] = best));
  }

  return agents.map((agent, index) => {
    const [layer, paint] = window.canvasOf(width, height);
    const out = paint.createImageData(width, height);
    let [left, top, right, bottom] = [width, height, 0, 0];
    for (let i = 0; i < width * height; i += 1) {
      const x = i % width;
      const y = Math.floor(i / width);
      let alpha = 0;
      if (owner[i] === index) {
        alpha = 255;
      } else if (background[i]) {
        // Viền khử răng cưa: điểm nền sát nhân vật và lệch màu nền thì giữ một phần
        const near = [i - 1, i + 1, i - width, i + width].some((k) => owner[k] === index);
        if (near) alpha = Math.min(255, Math.max(0, (distance(i) - 4) * 18));
      }
      if (!alpha) continue;
      out.data.set([d[i * 4], d[i * 4 + 1], d[i * 4 + 2], alpha], i * 4);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
    paint.putImageData(out, 0, 0);

    const pad = 6;
    const w = right - left + 1 + pad * 2;
    const h = bottom - top + 1 + pad * 2;
    const [full, fullContext] = window.canvasOf(w * 2, h * 2);
    fullContext.drawImage(layer, left - pad, top - pad, w, h, 0, 0, w * 2, h * 2);

    const [hx, hy, size] = agent.head;
    const [portrait, portraitContext] = window.canvasOf(256, 256);
    portraitContext.drawImage(layer, hx - size / 2, hy - size / 2, size, size, 0, 0, 256, 256);
    return { id: agent.id, full: full.toDataURL(), portrait: portrait.toDataURL() };
  });
}

/**
 * Tách 5 cột của một bảng khung hạng trên nền xanh đen: khung (kèm tỉ lệ so với lỗ tròn giữa vòng,
 * để web đặt chân dung đúng chỗ) và huy chương.
 */
async function cutRankSheet(src, { ranks, ringY, medalTop, holeLimit }, mark) {
  const image = await window.load(src);
  const { width, height } = image;
  const [, context] = window.canvasOf(width, height);
  context.drawImage(image, 0, 0);
  const d = context.getImageData(0, 0, width, height).data;
  const bg = [d[0], d[1], d[2]];
  const distance = (i) => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]);
  const [LOW, HIGH] = [12, 46];
  const background = window.flood(width, height, window.borderOf(width, height), (i) => distance(i) < HIGH);
  const column = width / ranks.length;

  return ranks.map((id, index) => {
    const left = Math.round(index * column);
    const right = Math.round((index + 1) * column);
    // Tâm và bán kính lỗ: dò từ giữa cột ra bốn phía tới khi gặp viền vòng
    let cx = Math.round((left + right) / 2);
    let cy = ringY;
    const reach = (dx, dy) => {
      let step = 0;
      while (step < column && distance((cy + dy * step) * width + cx + dx * step) < holeLimit) step += 1;
      return step;
    };
    let radius = 0;
    for (let pass = 0; pass < 3; pass += 1) {
      const [west, east] = [reach(-1, 0), reach(1, 0)];
      cx += Math.round((east - west) / 2);
      radius = Math.round((west + east) / 2);
      cy += radius - reach(0, -1);
    }
    const hole = window.flood(width, height, [cy * width + cx], (i) => {
      const gap = Math.hypot((i % width) - cx, Math.floor(i / width) - cy);
      return gap < radius + 3 && distance(i) < holeLimit;
    });

    const alphaAt = (x, y) => {
      const i = y * width + x;
      const gap = Math.hypot(x - cx, y - cy);
      if (hole[i] || gap < radius * 0.86) return 0;
      const tint = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
      if (Math.hypot(x - mark[0], y - mark[1]) < mark[2] && tint < 30 && distance(i) < 190) return 0;
      return background[i] ? Math.max(0, Math.min(1, (distance(i) - LOW) / (HIGH - LOW))) : 1;
    };
    /** Ảnh của một vùng, đã bỏ màu nền lẫn trong viền mờ và các hạt rời, cắt sát. */
    const cut = (top, bottom, inner = 0) => {
      const w = right - left;
      const h = bottom - top;
      const [canvas, paint] = window.canvasOf(w, h);
      const out = paint.createImageData(w, h);
      const alphas = new Float32Array(w * h);
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          if (inner && Math.hypot(left + x - cx, top + y - cy) < inner) continue;
          const alpha = alphaAt(left + x, top + y);
          if (alpha >= 0.04) alphas[y * w + x] = alpha;
        }
      }
      // Mảnh bé tí là hạt nhiễu hoặc chi tiết của cột bên cạnh lấn sang
      const visited = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i += 1) {
        if (visited[i] || !alphas[i]) continue;
        const region = window.flood(w, h, [i], (k) => alphas[k] > 0);
        const members = [];
        for (let k = 0; k < region.length; k += 1) {
          if (region[k]) {
            visited[k] = 1;
            members.push(k);
          }
        }
        if (members.length < 400) members.forEach((k) => (alphas[k] = 0));
      }
      let [x0, y0, x1, y1] = [w, h, 0, 0];
      for (let y = 0; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) {
          const alpha = alphas[y * w + x];
          if (!alpha) continue;
          const from = ((top + y) * width + left + x) * 4;
          const to = (y * w + x) * 4;
          for (let c = 0; c < 3; c += 1) out.data[to + c] = (d[from + c] - bg[c] * (1 - alpha)) / alpha;
          out.data[to + 3] = Math.round(alpha * 255);
          if (alpha > 0.35) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
        }
      }
      paint.putImageData(out, 0, 0);
      return { canvas, x0, y0, x1, y1 };
    };
    const trimmed = ({ canvas, x0, y0, x1, y1 }) => {
      const [out, paint] = window.canvasOf(x1 - x0 + 1, y1 - y0 + 1);
      paint.drawImage(canvas, -x0, -y0);
      return out.toDataURL();
    };

    const frame = cut(0, medalTop || height);
    // Khung cân hai bên tâm vòng
    const half = Math.max(cx - left - frame.x0, frame.x1 - (cx - left));
    const x0 = cx - left - half;
    const holeSize = radius * 2;
    const metrics = {
      w: Number(((half * 2 + 1) / holeSize).toFixed(3)),
      h: Number(((frame.y1 - frame.y0 + 1) / holeSize).toFixed(3)),
      cy: Number(((cy - frame.y0) / holeSize).toFixed(3)),
    };
    // Khung liền cánh: khoét phần vòng tròn, còn lại hình huy hiệu chữ V
    const medal = medalTop ? cut(medalTop, height) : cut(cy, height, radius * 1.22);
    return { id, metrics, frame: trimmed({ ...frame, x0, x1: x0 + half * 2 }), medal: trimmed(medal) };
  });
}

/** Vật phẩm: chỉ giữ quầng sáng sát vật, bỏ hạt nhiễu và dấu của công cụ vẽ, cắt vuông vừa khít. */
async function cutItem(src, mark) {
  const image = await window.load(src);
  const { width, height } = image;
  const [canvas, context] = window.canvasOf(width, height);
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height);
  const d = pixels.data;
  for (let i = 0; i < width * height; i += 1) {
    if (Math.hypot((i % width) - mark[0], Math.floor(i / width) - mark[1]) < mark[2]) d[i * 4 + 3] = 0;
  }
  // Phần đặc của vật: các mảng đậm đủ lớn
  const solid = (i) => d[i * 4 + 3] >= 215;
  const distance = new Int16Array(width * height).fill(-1);
  const seen = new Uint8Array(width * height);
  let queue = [];
  for (let i = 0; i < width * height; i += 1) {
    if (seen[i] || !solid(i)) continue;
    const region = window.flood(width, height, [i], solid);
    const members = [];
    for (let k = 0; k < region.length; k += 1) {
      if (region[k]) {
        seen[k] = 1;
        members.push(k);
      }
    }
    if (members.length < 600) continue;
    members.forEach((k) => (distance[k] = 0));
    queue = queue.concat(members);
  }
  const [NEAR, FAR] = [8, 30];
  for (let step = 1; step <= FAR; step += 1) {
    const next = [];
    for (const i of queue) {
      for (const k of [i - 1, i + 1, i - width, i + width]) {
        if (k < 0 || k >= width * height || distance[k] >= 0) continue;
        distance[k] = step;
        next.push(k);
      }
    }
    queue = next;
  }
  let [x0, y0, x1, y1] = [width, height, 0, 0];
  for (let i = 0; i < width * height; i += 1) {
    const gap = distance[i];
    const keep = gap < 0 ? 0 : Math.max(0, Math.min(1, (FAR - gap) / (FAR - NEAR)));
    d[i * 4 + 3] = Math.round(d[i * 4 + 3] * keep);
    if (d[i * 4 + 3] > 24) {
      x0 = Math.min(x0, i % width);
      y0 = Math.min(y0, Math.floor(i / width));
      x1 = Math.max(x1, i % width);
      y1 = Math.max(y1, Math.floor(i / width));
    }
  }
  context.putImageData(pixels, 0, 0);
  const side = Math.max(x1 - x0, y1 - y0) + 1;
  const size = Math.min(480, side);
  const [out, paint] = window.canvasOf(size, size);
  paint.drawImage(canvas, (x0 + x1 + 1 - side) / 2, (y0 + y1 + 1 - side) / 2, side, side, 0, 0, size, size);
  return out.toDataURL("image/webp", 0.9);
}

/** Ảnh chụp đồ vật trên nền trắng: loang từ mép, mềm viền một điểm ảnh rồi cắt sát. */
async function cutObject(src, { tolerance, soft }) {
  const image = await window.load(src);
  const { width, height } = image;
  const [canvas, context] = window.canvasOf(width, height);
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height);
  const d = pixels.data;
  const bg = [0, 0, 0];
  const border = window.borderOf(width, height);
  border.forEach((i) => bg.forEach((_, c) => (bg[c] += d[i * 4 + c] / border.length)));
  const chroma = (i) => Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) - Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const distance = (i) => Math.hypot(d[i * 4] - bg[0], d[i * 4 + 1] - bg[1], d[i * 4 + 2] - bg[2]);
  // `soft`: nền giấy có bóng đổ, nhận thêm mọi điểm sáng và gần như không màu
  const isBackground = (i) =>
    distance(i) < tolerance || (soft && chroma(i) < 20 && d[i * 4] > 148 && d[i * 4 + 1] > 142);
  const background = window.flood(width, height, border, isBackground);

  let [left, top, right, bottom] = [width, height, 0, 0];
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    if (background[i]) continue;
    const edge = [i - 1, i + 1, i - width, i + width].filter((k) => background[k]).length;
    alpha[i] = edge ? 255 - edge * 45 : 255;
  }
  // Bỏ các đốm rời (nhiễu nén, hạt bụi trên nền)
  const done = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    if (done[i] || !alpha[i]) continue;
    const region = window.flood(width, height, [i], (k) => alpha[k] > 0);
    const members = [];
    for (let k = 0; k < region.length; k += 1) {
      if (region[k]) {
        done[k] = 1;
        members.push(k);
      }
    }
    if (members.length < 400) members.forEach((k) => (alpha[k] = 0));
  }
  for (let i = 0; i < width * height; i += 1) {
    d[i * 4 + 3] = alpha[i];
    if (!alpha[i]) continue;
    left = Math.min(left, i % width);
    top = Math.min(top, Math.floor(i / width));
    right = Math.max(right, i % width);
    bottom = Math.max(bottom, Math.floor(i / width));
  }
  context.putImageData(pixels, 0, 0);
  const [out, paint] = window.canvasOf(right - left + 1, bottom - top + 1);
  paint.drawImage(canvas, -left, -top);
  return out.toDataURL();
}

// ───────────── Chạy ─────────────

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.evaluate(installHelpers);

    const agents = await page.evaluate(cutAgents, dataUrl("agents-grid.png"), AGENTS, SIGNATURE);
    agents.forEach(({ id, full, portrait }) => {
      save(path.join(WEB, "agents"), `${id}.png`, full);
      save(path.join(WEB, "agents", "portraits"), `${id}.png`, portrait);
      save(path.join(ADMIN, "agents"), `${id}.png`, portrait);
    });

    const frames = {};
    for (const sheet of RANK_SHEETS) {
      const cuts = await page.evaluate(cutRankSheet, dataUrl(sheet.file), sheet, SHEET_MARK);
      cuts.forEach(({ id, metrics, frame, medal }) => {
        frames[id] = metrics;
        save(path.join(WEB, "ranks"), `${id}-frame.png`, frame);
        save(path.join(WEB, "ranks"), `${id}-medal.png`, medal);
      });
    }
    console.log("Kích thước khung theo đường kính lỗ (domain/ranks.js):", JSON.stringify(frames));

    for (const name of ITEMS) {
      const url = await page.evaluate(cutItem, dataUrl(`items/${name}.webp`), ITEM_MARK);
      save(path.join(WEB, "items"), `${name}.webp`, url);
    }

    for (const beetle of BEETLES) {
      const url = await page.evaluate(cutObject, dataUrl(beetle.file), beetle);
      save(path.join(WEB, "companions", "thanh-giap-trung"), `${beetle.out}.png`, url);
    }
    console.log("Đã cắt xong.");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
