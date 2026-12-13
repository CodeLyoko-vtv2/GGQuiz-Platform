// Vẽ một khung hình của trận đấu lên Canvas và đổi tọa độ bấm chuột về tọa độ sân.
import { glow, paintEffects, paintGroundMarks, paintIce, paintProjectiles, paintUltimates } from "./paintEffects";
import { framePath, paintLabels } from "./paintLabels";
import { readPalette, watchTheme } from "./palette";
import { ENEMIES, WORLD } from "../../../domain/bangbang/config";
import { tankHome } from "../../../domain/bangbang/weapons";
import { t } from "../../../i18n";

const MAX_DPR = 1.5;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Ảnh nhuộm màu cho biến thể quái (vẽ sẵn một lần; trình duyệt không hỗ trợ filter thì giữ màu gốc). */
function tinted(sprite, filter) {
  if (!filter) return sprite;
  const canvas = document.createElement("canvas");
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext("2d");
  ctx.filter = filter;
  ctx.drawImage(sprite, 0, 0);
  return canvas;
}

/** Vẽ ảnh giữ tỉ lệ trong ô vuông cạnh `size`, tâm tại (x, y). */
function drawSprite(ctx, sprite, x, y, size) {
  const scale = size / Math.max(sprite.width, sprite.height);
  ctx.drawImage(sprite, x - (sprite.width * scale) / 2, y - (sprite.height * scale) / 2, sprite.width * scale, sprite.height * scale);
}

export function createRenderer(canvas, sprites) {
  const ctx = canvas.getContext("2d");
  const enemyArt = Object.fromEntries(
    Object.entries(ENEMIES).map(([type, def]) => [type, tinted(sprites[def.sprite], def.filter)])
  );
  const backdrop = document.createElement("canvas");
  const view = { scale: 1, offsetX: 0, offsetY: 0, worldWidth: WORLD.maxWidth, width: 0, height: 0 };
  let palette = readPalette();
  let labels = [];
  let shake = 0;
  let previous = 0;
  const unwatch = watchTheme(() => {
    palette = readPalette();
  });

  function paintBackdrop() {
    backdrop.width = Math.max(1, Math.round(view.worldWidth * view.scale));
    backdrop.height = Math.max(1, Math.round(WORLD.height * view.scale));
    const image = sprites["battlefield-bg"];
    const cover = Math.max(view.worldWidth / image.width, WORLD.height / image.height);
    const width = image.width * cover;
    const height = image.height * cover;
    // Sân rộng hơn 16:9 thì ảnh cao hơn sân: trượt sao cho hàng rào điện vẫn nằm đúng vạch phòng thủ
    const top = clamp(WORLD.wallY - height * (WORLD.wallY / WORLD.height), WORLD.height - height, 0);
    backdrop
      .getContext("2d")
      .drawImage(image, ((view.worldWidth - width) / 2) * view.scale, top * view.scale, width * view.scale, height * view.scale);
  }

  /** Trả về bề rộng sân (đơn vị thế giới) ứng với khung mới. */
  function resize(cssWidth, cssHeight) {
    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    view.width = cssWidth;
    view.height = cssHeight;
    view.dpr = dpr;
    view.worldWidth = clamp((WORLD.height * cssWidth) / Math.max(1, cssHeight), WORLD.minWidth, WORLD.maxWidth);
    view.scale = Math.min(canvas.width / view.worldWidth, canvas.height / WORLD.height);
    view.offsetX = (canvas.width - view.worldWidth * view.scale) / 2;
    view.offsetY = (canvas.height - WORLD.height * view.scale) / 2;
    paintBackdrop();
    return view.worldWidth;
  }

  function paintWall(state, time) {
    const width = state.width;
    const hurt = state.wallHp <= 35;
    // Dòng năng lượng chạy dọc hàng rào; có khiên thì dựng thành tường sáng
    ctx.strokeStyle = hurt ? "#fb7185" : "#22d3ee";
    ctx.lineWidth = state.shield > 0 ? 8 : 3;
    ctx.globalAlpha = 0.55 + Math.sin(time * 6) * 0.2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 40) ctx.lineTo(x, WORLD.wallY + Math.sin(time * 9 + x) * 4);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (state.shield > 0) {
      const gradient = ctx.createLinearGradient(0, WORLD.wallY - 110, 0, WORLD.wallY);
      gradient.addColorStop(0, "transparent");
      gradient.addColorStop(1, "rgb(34 211 238 / 0.5)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, WORLD.wallY - 110, width, 110);
    }

    const barWidth = Math.min(620, width * 0.7);
    const x = (width - barWidth) / 2;
    const y = WORLD.height - 34;
    framePath(ctx, palette, x, y, barWidth, 30, 8);
    ctx.fillStyle = palette.panel;
    ctx.fill();
    ctx.fillStyle = hurt ? palette.accent : palette.accent2;
    ctx.fillRect(x + 5, y + 5, ((barWidth - 10) * state.wallHp) / 100, 20);
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.border;
    framePath(ctx, palette, x, y, barWidth, 30, 8);
    ctx.stroke();
    ctx.font = `800 19px ${palette.fontDisplay}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.panel;
    const label = t("Chốt chặn Trái Đất {hp}%", { hp: Math.ceil(state.wallHp) });
    ctx.strokeText(label, width / 2, y + 15);
    ctx.fillStyle = palette.text;
    ctx.fillText(label, width / 2, y + 15);
  }

  function paintEnemies(state, time) {
    for (const enemy of [...state.enemies].sort((a, b) => a.y - b.y)) {
      const x = enemy.u * state.width;
      const bob = state.freeze > 0 ? 0 : Math.sin(time * 5 + enemy.id) * 3;
      const art = enemyArt[enemy.type];
      if (enemy.type === "armored" || enemy.type === "swift") {
        glow(ctx, x, enemy.y, enemy.size * 0.7, enemy.type === "swift" ? "#c084fc" : "#fb923c", 0.45);
      }
      drawSprite(ctx, art, x, enemy.y + bob, enemy.size);
      if (enemy.flash > 0) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = enemy.flash * 4;
        drawSprite(ctx, art, x, enemy.y + bob, enemy.size);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      if (state.freeze > 0) paintIce(ctx, x, enemy.y, enemy.size, enemy.id);
      else if (enemy.slow > 0) glow(ctx, x, enemy.y + enemy.size * 0.3, enemy.size * 0.45, "#38bdf8", 0.55);
    }
  }

  function paintTanks(state, time) {
    for (const tank of state.tanks) {
      const home = tankHome({ state, tankY: WORLD.tankY }, tank.slot);
      const x = tank.pose?.x ?? home.x;
      const y = (tank.pose?.y ?? home.y) + tank.recoil * 60;
      const size = home.size * (tank.pose?.scale ?? 1);
      if (tank.rage >= 100) glow(ctx, x, y + 6, size * 0.75, "#facc15", 0.55 + Math.sin(time * 8) * 0.2);
      if (state.boost > 0) glow(ctx, x, y + size * 0.3, size * 0.55, "#fb923c", 0.7);
      drawSprite(ctx, sprites[tank.def.sprite], x, y, size);
    }
  }

  function banner(title, subtitle, warning) {
    const x = view.worldWidth / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgb(8 10 20 / 0.72)";
    ctx.fillRect(0, 300, view.worldWidth, 150);
    ctx.fillStyle = warning ? "#ff4d6d" : "#e0f2fe";
    ctx.font = `900 ${view.worldWidth < 800 ? 46 : 72}px ${palette.fontDisplay}`;
    ctx.fillText(title, x, subtitle ? 352 : 375, view.worldWidth - 30);
    if (subtitle) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `600 26px ${palette.fontBody}`;
      ctx.fillText(subtitle, x, 420, view.worldWidth - 30);
    }
  }

  /**
   * `battle`: mô phỏng; `options`: { badgeOf(enemy), promptOf(enemy), bossWave }.
   */
  function draw(battle, { badgeOf, promptOf }, now) {
    const { state } = battle;
    const delta = previous ? Math.min(0.1, (now - previous) / 1000) : 0;
    previous = now;
    const time = now / 1000;
    shake = Math.max(0, shake - delta);
    const jolt = shake > 0 ? Math.sin(time * 90) * shake * 28 : 0;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0b0c16";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(backdrop, view.offsetX + jolt * view.scale, view.offsetY);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX + jolt * view.scale, view.offsetY);

    paintWall(state, time);
    paintGroundMarks(ctx, state.actions);
    paintEnemies(state, time);
    paintUltimates(ctx, state, time);
    paintTanks(state, time);
    paintProjectiles(ctx, state.projectiles);
    paintEffects(ctx, state.effects);

    if (state.freeze > 0) {
      ctx.fillStyle = "rgb(186 230 253 / 0.14)";
      ctx.fillRect(0, 0, state.width, WORLD.height);
    }

    const items = battle.targets().map((enemy) => ({
      id: enemy.id,
      x: enemy.u * state.width,
      y: enemy.y,
      size: enemy.size,
      prompt: promptOf(enemy, battle),
      badge: badgeOf(enemy, battle),
      health: clamp((enemy.hp - enemy.incoming) / enemy.maxHp, 0, 1),
      boss: enemy.type === "boss",
      focused: enemy.id === state.focusId,
    }));
    labels = paintLabels(ctx, palette, items, state.width);

    if (state.phase === "intro") {
      if (battle.isBossWave()) banner(t("Cảnh báo: Alien Dreadnought!"), t("Nói đúng từng từ để phá lõi năng lượng"), true);
      else banner(t("Đợt {wave}/{waves}", { wave: state.wave, waves: state.waves }), t("Chuẩn bị khai hỏa"), false);
    }
  }

  /** Bấm vào đâu: { id, speak } của kẻ địch, hoặc null. */
  function hitTest(cssX, cssY, state) {
    const x = (cssX * view.dpr - view.offsetX) / view.scale;
    const y = (cssY * view.dpr - view.offsetY) / view.scale;
    for (let i = labels.length - 1; i >= 0; i -= 1) {
      const label = labels[i];
      if (Math.hypot(x - label.speaker.x, y - label.speaker.y) <= label.speaker.radius) return { id: label.id, speak: true };
      if (x >= label.x && x <= label.x + label.width && y >= label.y && y <= label.y + label.height) return { id: label.id, speak: false };
    }
    const enemy = state.enemies.find((item) => Math.hypot(x - item.u * state.width, y - item.y) <= item.size / 2);
    return enemy ? { id: enemy.id, speak: false } : null;
  }

  return {
    resize,
    draw,
    hitTest,
    shake: () => {
      shake = 0.35;
    },
    destroy: unwatch,
  };
}
