// Khung đề trên đầu từng kẻ địch: chữ / ảnh, thanh máu, nút loa. Trả về các vùng bấm được.

const FONT_SIZE = 27;
const LINE = 32;
const PAD = 12;
const SPEAKER = 34;
const IMAGE_HEIGHT = 72;
const MAX_LINES = 2;

const images = new Map();
const wrapped = new Map();

function picture(src) {
  if (!images.has(src)) {
    const image = new Image();
    image.src = src;
    images.set(src, image);
    if (images.size > 80) images.delete(images.keys().next().value);
  }
  const image = images.get(src);
  return image.complete && image.naturalWidth ? image : null;
}

/** Ngắt dòng theo từ (chữ viết liền thì ngắt theo ký tự), tối đa 2 dòng kèm "…". */
function wrap(ctx, text, maxWidth) {
  const key = `${ctx.font}|${Math.round(maxWidth)}|${text}`;
  const cached = wrapped.get(key);
  if (cached) return cached;
  const lines = [];
  let line = "";
  const push = (piece, gap) => {
    const next = line ? line + gap + piece : piece;
    if (ctx.measureText(next).width <= maxWidth) line = next;
    else if (line && ctx.measureText(piece).width <= maxWidth) {
      lines.push(line);
      line = piece;
    } else [...piece].forEach((char, i) => push(char, i === 0 ? gap : ""));
  };
  text.split(/\s+/).filter(Boolean).forEach((word) => push(word, " "));
  if (line) lines.push(line);
  if (lines.length > MAX_LINES) {
    lines.length = MAX_LINES;
    let last = lines[MAX_LINES - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
    lines[MAX_LINES - 1] = `${last}…`;
  }
  wrapped.set(key, lines);
  if (wrapped.size > 300) wrapped.delete(wrapped.keys().next().value);
  return lines;
}

export function framePath(ctx, palette, x, y, width, height, cut = 10) {
  ctx.beginPath();
  if (palette.chamfer) {
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + width, y);
    ctx.lineTo(x + width, y + height - cut);
    ctx.lineTo(x + width - cut, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
  } else {
    ctx.roundRect(x, y, width, height, Math.max(8, palette.radius * 2));
  }
}

function speakerIcon(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 4);
  ctx.lineTo(x - 4, y - 4);
  ctx.lineTo(x + 2, y - 10);
  ctx.lineTo(x + 2, y + 10);
  ctx.lineTo(x - 4, y + 4);
  ctx.lineTo(x - 9, y + 4);
  ctx.closePath();
  ctx.fill();
  for (const radius of [6, 11]) {
    ctx.beginPath();
    ctx.arc(x + 2, y, radius, -0.8, 0.8);
    ctx.stroke();
  }
}

const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Đẩy khung lên (hết chỗ thì xuống) cho tới khi không đè khung đã đặt. */
function settle(rect, placed) {
  const start = rect.y;
  for (const direction of [-1, 1]) {
    rect.y = start;
    for (let i = 0; i < 6; i += 1) {
      const hit = placed.find((other) => overlaps(rect, other));
      if (!hit) return;
      rect.y = direction < 0 ? hit.y - rect.height - 4 : hit.y + hit.height + 4;
      if (rect.y < 4) break;
    }
  }
  rect.y = start;
}

/**
 * `items`: [{ id, x, y, size, prompt, badge, health, boss, focused }] xếp con gấp trước.
 * Vẽ xong trả về [{ id, x, y, width, height, speaker: { x, y, radius } }].
 */
export function paintLabels(ctx, palette, items, worldWidth) {
  const maxWidth = Math.min(340, Math.max(210, worldWidth / Math.max(2, Math.floor(worldWidth / 290)) - 12));
  const placed = [];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  return items.map((item) => {
    ctx.font = `700 ${FONT_SIZE}px ${palette.fontBody}`;
    const textWidth = maxWidth - PAD * 2 - SPEAKER;
    const lines = item.prompt.text ? wrap(ctx, item.prompt.text, textWidth) : [];
    const image = item.prompt.image ? picture(item.prompt.image) : null;
    const imageWidth = image ? Math.min(textWidth, (image.naturalWidth / image.naturalHeight) * IMAGE_HEIGHT) : 0;
    const content = Math.max(imageWidth, 70, ...lines.map((line) => ctx.measureText(line).width));
    const width = Math.min(maxWidth, content + PAD * 2 + SPEAKER);
    const badgeHeight = item.badge ? 22 : 0;
    const height = PAD + (image ? IMAGE_HEIGHT + 4 : 0) + lines.length * LINE + badgeHeight + 14;
    const rect = {
      x: Math.min(worldWidth - width - 4, Math.max(4, item.x - width / 2)),
      y: Math.max(4, item.y - item.size / 2 - height - 2),
      width,
      height,
    };
    settle(rect, placed);
    placed.push(rect);

    framePath(ctx, palette, rect.x, rect.y, width, height);
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = palette.panel;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = item.focused ? 4 : 2;
    ctx.strokeStyle = item.focused ? palette.accent : item.boss ? "#f472b6" : palette.border;
    ctx.stroke();

    const centerX = rect.x + (width - SPEAKER) / 2;
    let y = rect.y + PAD - 2;
    if (image) {
      ctx.drawImage(image, centerX - imageWidth / 2, y, imageWidth, IMAGE_HEIGHT);
      y += IMAGE_HEIGHT + 4;
    }
    ctx.fillStyle = palette.text;
    for (const line of lines) {
      ctx.fillText(line, centerX, y + LINE / 2);
      y += LINE;
    }
    if (item.badge) {
      ctx.font = `700 17px ${palette.fontDisplay}`;
      ctx.fillStyle = palette.accentText;
      ctx.fillText(item.badge, centerX, y + 11, width - SPEAKER - 8);
      y += badgeHeight;
    }
    const barWidth = width - PAD * 2;
    ctx.fillStyle = palette.border;
    ctx.fillRect(rect.x + PAD, y + 2, barWidth, 6);
    ctx.fillStyle = item.boss ? "#f472b6" : palette.accent2;
    ctx.fillRect(rect.x + PAD, y + 2, barWidth * item.health, 6);

    const speaker = { x: rect.x + width - SPEAKER / 2 - 4, y: rect.y + PAD + 14, radius: 24 };
    ctx.beginPath();
    ctx.arc(speaker.x, speaker.y, 17, 0, Math.PI * 2);
    ctx.fillStyle = palette.accent;
    ctx.fill();
    speakerIcon(ctx, speaker.x, speaker.y, palette.onAccent);
    return { id: item.id, ...rect, speaker };
  });
}
