// Hình vẽ dự phòng khi thiếu tệp ảnh: chiến xa và quái tự thiết kế, mỗi loại một màu.

const TANK_COLORS = { pegasus: "#bfe3ff", ironman: "#e11d48", panda: "#4ade80", gundam3: "#3b82f6" };

function canvasOf(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"));
  return canvas;
}

function box(ctx, x, y, width, height, fill, radius = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function disc(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
}

function tank(color) {
  return canvasOf(256, 256, (ctx) => {
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#111827";
    for (const x of [18, 188]) {
      box(ctx, x, 48, 50, 190, "#4b5563", 20);
      for (let y = 68; y < 228; y += 26) box(ctx, x + 6, y, 38, 10, "#9ca3af", 4);
    }
    box(ctx, 58, 88, 140, 140, color, 28);
    for (const x of [96, 138]) box(ctx, x, 12, 22, 110, "#d1d5db", 8);
    disc(ctx, 128, 150, 46, "#1f2937");
    disc(ctx, 128, 150, 24, color);
  });
}

function alien(color) {
  return canvasOf(256, 256, (ctx) => {
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#0b0f19";
    ctx.lineCap = "round";
    // Sáu chân gập
    for (const side of [-1, 1]) {
      for (const [from, knee, tip] of [[96, 70, 40], [128, 128, 128], [160, 188, 224]]) {
        ctx.beginPath();
        ctx.moveTo(128 + side * 50, from);
        ctx.lineTo(128 + side * 96, knee - 14);
        ctx.lineTo(128 + side * 116, tip + 12);
        ctx.strokeStyle = "#374151";
        ctx.lineWidth = 16;
        ctx.stroke();
      }
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#0b0f19";
    disc(ctx, 128, 118, 72, "#312e81");
    disc(ctx, 128, 104, 34, color);
    disc(ctx, 128, 196, 40, "#1f2937");
    disc(ctx, 112, 196, 9, color);
    disc(ctx, 144, 196, 9, color);
  });
}

function battlefield() {
  return canvasOf(1600, 900, (ctx) => {
    const ground = ctx.createLinearGradient(0, 0, 0, 900);
    ground.addColorStop(0, "#2a1633");
    ground.addColorStop(0.35, "#4a3526");
    ground.addColorStop(0.75, "#5a4630");
    ground.addColorStop(1, "#374151");
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, 1600, 900);
    // Hố đạn rải theo công thức cố định để ảnh không đổi giữa các lần vẽ
    ctx.fillStyle = "rgb(0 0 0 / 0.22)";
    for (let i = 0; i < 26; i += 1) {
      ctx.beginPath();
      ctx.ellipse((i * 397) % 1600, 60 + ((i * 211) % 600), 24 + ((i * 17) % 46), 12 + ((i * 11) % 22), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#6b7280";
    ctx.fillRect(0, 720, 1600, 180);
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(0, 712, 1600, 8);
  });
}

export function vectorSprite(name) {
  if (name === "battlefield-bg") return battlefield();
  if (name === "alien-scout") return alien("#4ade80");
  if (name === "alien-boss") return alien("#f472b6");
  return tank(TANK_COLORS[name] || "#94a3b8");
}
