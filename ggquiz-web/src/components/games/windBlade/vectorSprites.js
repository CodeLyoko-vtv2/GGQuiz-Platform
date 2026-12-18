// Hình vẽ dự phòng khi thiếu ảnh trong public/games/wind-blade/: nhân vật riêng của GGQuiz, vẽ bằng Canvas.

const INK = "#10151d";

function canvas(width, height, paint) {
  const node = document.createElement("canvas");
  node.width = width;
  node.height = height;
  const ctx = node.getContext("2d");
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  paint(ctx);
  return node;
}

function shape(ctx, points, fill, line = 5) {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function disc(ctx, x, y, radius, fill, line = 5) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (!line) return;
  ctx.lineWidth = line;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function stroke(ctx, from, to, color, width) {
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 6;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

const legs = (ctx, color) => {
  shape(ctx, [[92, 190], [118, 190], [104, 268], [76, 268]], color);
  shape(ctx, [[126, 190], [152, 190], [170, 268], [142, 268]], color);
};

const DRAWINGS = {
  // Lãng khách đội nón lá, khăn xanh ngọc, một thanh kiếm thẳng (nhìn sang trái)
  hero: () =>
    canvas(240, 280, (ctx) => {
      legs(ctx, "#2b3a55");
      shape(ctx, [[150, 100], [222, 150], [186, 156], [214, 186], [160, 170]], "#19b7a0");
      shape(ctx, [[86, 100], [158, 100], [168, 200], [76, 200]], "#3d5a80");
      shape(ctx, [[84, 176], [160, 176], [162, 192], [82, 192]], "#c99b4a");
      disc(ctx, 120, 82, 30, "#e0ac83");
      shape(ctx, [[50, 72], [120, 18], [190, 72], [120, 62]], "#d9b96a");
      shape(ctx, [[88, 96], [154, 96], [132, 122]], "#22d3b6");
      stroke(ctx, [96, 158], [14, 214], "#dbe7f3", 9);
      stroke(ctx, [96, 158], [122, 142], "#7a4a2a", 11);
      disc(ctx, 98, 156, 11, "#e0ac83");
    }),
  // Kiếm khách mặt nạ trăng khuyết, hai đoản kiếm tím
  "rival-shade": () =>
    canvas(240, 280, (ctx) => {
      legs(ctx, "#1f1b2e");
      shape(ctx, [[82, 96], [160, 96], [196, 232], [150, 210], [120, 238], [90, 210], [46, 232]], "#3b2a58");
      stroke(ctx, [70, 150], [16, 226], "#c084fc", 9);
      stroke(ctx, [172, 150], [226, 78], "#c084fc", 9);
      disc(ctx, 121, 72, 34, "#e8e6f0");
      shape(ctx, [[92, 56], [66, 8], [110, 38]], "#8b5cf6");
      shape(ctx, [[150, 56], [176, 8], [132, 38]], "#8b5cf6");
      shape(ctx, [[98, 66], [116, 74], [100, 80]], INK, 1);
      shape(ctx, [[144, 66], [126, 74], [142, 80]], INK, 1);
    }),
  // Nữ tướng cầm đại đao ngọc lục
  "rival-blade": () =>
    canvas(260, 280, (ctx) => {
      legs(ctx, "#233b35");
      shape(ctx, [[84, 100], [158, 100], [172, 206], [70, 206]], "#2f6f5b");
      shape(ctx, [[62, 92], [108, 96], [92, 130], [64, 120]], "#b08a3e");
      disc(ctx, 122, 74, 30, "#d9a47c");
      shape(ctx, [[88, 74], [94, 40], [130, 28], [164, 50], [158, 110], [146, 66], [110, 56]], "#b4233c");
      stroke(ctx, [104, 176], [176, 136], "#5b4632", 12);
      shape(ctx, [[166, 130], [244, 44], [256, 96], [222, 126], [192, 156]], "#4ade80");
      disc(ctx, 134, 160, 11, "#d9a47c");
    }),
  "ally-colossus": () =>
    canvas(300, 300, (ctx) => {
      shape(ctx, [[96, 190], [132, 196], [122, 288], [70, 288]], "#5b6472");
      shape(ctx, [[168, 196], [206, 190], [232, 288], [180, 288]], "#5b6472");
      shape(ctx, [[70, 90], [118, 46], [190, 50], [236, 96], [210, 208], [96, 208]], "#7b8594");
      shape(ctx, [[72, 96], [20, 150], [30, 232], [86, 224], [94, 150]], "#687282");
      shape(ctx, [[232, 100], [284, 152], [274, 236], [218, 226], [206, 150]], "#687282");
      shape(ctx, [[118, 66], [184, 66], [176, 118], [126, 118]], "#8d97a6");
      disc(ctx, 137, 90, 8, "#5eead4", 3);
      disc(ctx, 167, 90, 8, "#5eead4", 3);
      stroke(ctx, [150, 124], [134, 196], "#5eead4", 4);
    }),
  // Tiểu yêu cầm chùy
  "grunt-melee": () =>
    canvas(220, 240, (ctx) => {
      shape(ctx, [[82, 178], [104, 178], [96, 228], [72, 228]], "#4a2f27");
      shape(ctx, [[120, 178], [142, 178], [152, 228], [128, 228]], "#4a2f27");
      disc(ctx, 112, 146, 46, "#b3522f");
      disc(ctx, 112, 80, 38, "#d9713f");
      shape(ctx, [[84, 58], [62, 18], [102, 46]], "#f2e2c4");
      shape(ctx, [[140, 58], [164, 18], [122, 46]], "#f2e2c4");
      disc(ctx, 100, 80, 7, "#fde047", 3);
      disc(ctx, 130, 80, 7, "#fde047", 3);
      stroke(ctx, [146, 160], [190, 96], "#7a5134", 11);
      disc(ctx, 192, 90, 24, "#6b7280");
    }),
  // Tiểu yêu cầm quả cầu lửa
  "grunt-caster": () =>
    canvas(220, 240, (ctx) => {
      shape(ctx, [[112, 66], [170, 224], [54, 224]], "#8a2f55");
      disc(ctx, 112, 84, 36, "#2a1622");
      shape(ctx, [[74, 82], [112, 16], [150, 82], [112, 58]], "#b83f6d");
      disc(ctx, 100, 90, 6, "#fb923c", 2);
      disc(ctx, 128, 90, 6, "#fb923c", 2);
      stroke(ctx, [140, 180], [184, 96], "#7a5134", 9);
      disc(ctx, 188, 80, 20, "#fb923c");
      disc(ctx, 188, 80, 9, "#fde68a", 0);
    }),
  "arena-bg": () =>
    canvas(1600, 900, (ctx) => {
      ctx.fillStyle = "#24452f";
      ctx.fillRect(0, 0, 1600, 900);
      for (let i = 0; i < 260; i += 1) disc(ctx, (i * 397) % 1600, (i * 211) % 900, 6 + (i % 7), i % 3 ? "#2e5539" : "#1d3a28", 0);
      ctx.fillStyle = "#6f7468";
      ctx.beginPath();
      ctx.ellipse(800, 460, 560, 350, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#565b52";
      ctx.lineWidth = 8;
      for (const scale of [1, 0.72, 0.44, 0.16]) {
        ctx.beginPath();
        ctx.ellipse(800, 460, 560 * scale, 350 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * i) / 4;
        ctx.beginPath();
        ctx.moveTo(800, 460);
        ctx.lineTo(800 + Math.cos(angle) * 560, 460 + Math.sin(angle) * 350);
        ctx.stroke();
      }
    }),
};

export const vectorSprite = (name) => DRAWINGS[name]();
