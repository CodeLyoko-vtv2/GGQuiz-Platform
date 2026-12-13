// Khung chữ trên đầu địch, vẽ theo pixel màn hình để luôn sắc nét: đề bài, mặt chữ cần gõ và thanh máu.
import { BOSS_NAMES } from "./labels";
import { LAYER } from "../../../domain/windBlade/config";

const TYPED = "#3ee8c8";
const PENDING = "#ffffff";
const WRONG = "#ff5a67";
const MASK_LIMIT = 26;

/** Mặt chữ: phần đã gõ hiện chữ, phần gợi ý hiện trắng, còn lại là chấm (trừ chế độ hiện sẵn). */
export function maskOf({ form, done, hints }, showWord) {
  return [...form].map((char, index) => {
    if (index < done) return { char, typed: true };
    if (char === " ") return { char: " ", typed: false };
    return { char: showWord || index < hints ? char : "•", typed: false };
  });
}

/** Cắt đề bài thành tối đa hai dòng vừa bề rộng; chữ viết liền thì ngắt theo ký tự. */
function wrap(ctx, text, width) {
  if (ctx.measureText(text).width <= width) return [text];
  const units = text.includes(" ") ? text.split(/(?<= )/) : [...text];
  const lines = [""];
  for (const unit of units) {
    const line = lines.at(-1) + unit;
    if (ctx.measureText(line).width <= width || !lines.at(-1)) lines[lines.length - 1] = line;
    else if (lines.length < 2) lines.push(unit);
    else {
      lines[1] = `${lines[1].trimEnd()}…`;
      break;
    }
  }
  return lines;
}

/** Đo trước để xếp các khung không chồng lên nhau. */
export function measureLabel(ctx, { enemy, view, palette, compact }) {
  const size = compact ? 11 : 13;
  const boss = enemy.kind in BOSS_NAMES;
  const promptFont = `700 ${size}px ${palette.fontBody}`;
  const maskFont = `800 ${size + 2}px "JetBrains Mono", monospace`;
  ctx.font = promptFont;
  const lines = wrap(ctx, enemy.word.prompt.text, compact ? 130 : 220);
  let widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
  const info = view.infoOf(enemy);
  let mask = maskOf({ ...info, hints: enemy.hints }, view.showWord);
  if (mask.length > MASK_LIMIT) {
    // Từ quá dài: trượt khung nhìn theo chỗ đang gõ
    const start = Math.max(0, Math.min(info.done - 8, mask.length - MASK_LIMIT));
    mask = mask.slice(start, start + MASK_LIMIT);
  }
  ctx.font = maskFont;
  widest = Math.max(widest, ctx.measureText(mask.map((item) => item.char).join("")).width, boss ? 130 : 66);
  if (boss) {
    // Tên tướng dài hơn đề thì khung nới theo tên
    ctx.font = `800 ${size - 1}px ${palette.fontDisplay}`;
    widest = Math.max(widest, ctx.measureText(BOSS_NAMES[enemy.kind].toUpperCase()).width);
  }
  const lineHeight = size + 4;
  return {
    enemy,
    lines,
    mask,
    promptFont,
    maskFont,
    size,
    lineHeight,
    boss,
    width: widest + 18,
    height: (boss ? lineHeight : 0) + lines.length * lineHeight + lineHeight + (boss ? 16 : 13),
  };
}

export function paintLabel(ctx, label, { x, y }, { palette, locked, wrong }) {
  const { enemy, lines, mask, width, height, lineHeight, boss } = label;
  const left = x - width / 2;
  const cut = palette.chamfer ? 8 : 0;
  ctx.beginPath();
  if (cut) {
    ctx.moveTo(left + cut, y);
    ctx.lineTo(left + width, y);
    ctx.lineTo(left + width, y + height - cut);
    ctx.lineTo(left + width - cut, y + height);
    ctx.lineTo(left, y + height);
    ctx.lineTo(left, y + cut);
    ctx.closePath();
  } else ctx.roundRect(left, y, width, height, Math.max(3, palette.radius));
  // Nền luôn tối để chữ trắng và xanh đọc rõ ở cả giao diện sáng
  ctx.fillStyle = "rgba(12, 17, 25, 0.88)";
  ctx.fill();
  ctx.lineWidth = locked ? 2.5 : 1;
  ctx.strokeStyle = locked ? (wrong ? WRONG : TYPED) : "rgba(255, 255, 255, 0.28)";
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let row = y + 6 + lineHeight / 2;
  if (boss) {
    ctx.font = `800 ${label.size - 1}px ${palette.fontDisplay}`;
    ctx.fillStyle = enemy.kind === "blade" ? "#86efac" : "#fca5a5";
    ctx.fillText(BOSS_NAMES[enemy.kind].toUpperCase(), x, row);
    row += lineHeight;
  }
  ctx.font = label.promptFont;
  ctx.fillStyle = "#e8edf5";
  for (const line of lines) {
    ctx.fillText(line, x, row);
    row += lineHeight;
  }

  ctx.font = label.maskFont;
  ctx.textAlign = "left";
  const total = mask.reduce((sum, item) => sum + ctx.measureText(item.char).width, 0);
  let cursor = x - total / 2;
  for (const item of mask) {
    ctx.fillStyle = item.typed ? TYPED : PENDING;
    ctx.fillText(item.char, cursor, row);
    cursor += ctx.measureText(item.char).width;
  }

  const layers = Math.round(enemy.maxHp / LAYER);
  const barTop = y + height - (boss ? 10 : 7);
  const barHeight = boss ? 6 : 3;
  const slot = (width - 14) / layers;
  for (let i = 0; i < layers; i += 1) {
    const filled = Math.max(0, Math.min(1, (enemy.hp - i * LAYER) / LAYER));
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    ctx.fillRect(left + 7 + i * slot, barTop, slot - 2, barHeight);
    ctx.fillStyle = "#f87171";
    ctx.fillRect(left + 7 + i * slot, barTop, (slot - 2) * filled, barHeight);
  }
}

/** Đẩy các khung chồng nhau lên trên, hết chỗ thì đẩy xuống; tất cả luôn nằm trong màn hình. */
export function placeLabels(labels, screen) {
  const placed = [];
  for (const label of [...labels].sort((a, b) => b.anchor.y - a.anchor.y)) {
    const x = Math.max(label.width / 2 + 2, Math.min(screen.width - label.width / 2 - 2, label.anchor.x));
    const wanted = Math.max(2, Math.min(screen.height - label.height - 2, label.anchor.y - label.height));
    const slide = (next) => {
      let y = wanted;
      const hits = (other) => Math.abs(other.x - x) < (other.width + label.width) / 2 && y < other.y + other.height && y + label.height > other.y;
      for (let blocker = placed.find(hits); blocker && y >= 2; blocker = placed.find(hits)) y = next(blocker);
      return y;
    };
    let y = slide((blocker) => blocker.y - label.height - 2);
    if (y < 2) y = slide((blocker) => blocker.y + blocker.height + 2);
    placed.push({ ...label, x, y });
  }
  return placed;
}
