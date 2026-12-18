// Đạn, tuyệt chiêu và hiệu ứng nổ. Mọi thứ tính từ tuổi của hiệu ứng nên không giữ mảng hạt nào.

const glows = new Map();

/** Quầng sáng vẽ sẵn một lần cho mỗi màu (rẻ hơn shadowBlur ở từng khung hình). */
export function glow(ctx, x, y, radius, color, alpha = 1) {
  let sprite = glows.get(color);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = 128;
    const paint = sprite.getContext("2d");
    const gradient = paint.createRadialGradient(64, 64, 4, 64, 64, 64);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.25, color);
    gradient.addColorStop(1, "transparent");
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, 128, 128);
    glows.set(color, sprite);
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

function disc(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function bambooStick(ctx, length, width) {
  ctx.fillStyle = "#65a30d";
  ctx.fillRect(-length / 2, -width / 2, length, width);
  ctx.fillStyle = "#365314";
  for (const x of [-length / 6, length / 6]) ctx.fillRect(x - 2, -width / 2 - 2, 4, width + 4);
  ctx.fillStyle = "#bef264";
  ctx.fillRect(-length / 2, -width / 2 + 2, length, 2);
}

const PROJECTILES = {
  orb(ctx, shot) {
    glow(ctx, 0, 0, 34, shot.color);
    disc(ctx, 0, 0, 9, "#ffffff");
  },
  slug(ctx) {
    glow(ctx, -6, 0, 16, "#bae6fd", 0.8);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-10, -4, 20, 8);
    disc(ctx, 10, 0, 4, "#f8fafc");
  },
  bamboo(ctx) {
    bambooStick(ctx, 46, 12);
  },
  bun(ctx) {
    disc(ctx, 0, 0, 32, "#fffbeb");
    ctx.strokeStyle = "#d6a756";
    ctx.lineWidth = 3;
    ctx.stroke();
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(i * 1.26) * 16, Math.sin(i * 1.26) * 4, Math.cos(i * 1.26 + 0.5) * 24, Math.sin(i * 1.26 + 0.5) * 24);
      ctx.stroke();
    }
  },
  laser(ctx, shot) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = shot.color;
    ctx.fillRect(-34, -6, 68, 12);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-30, -2.5, 60, 5);
  },
};

export function paintProjectiles(ctx, projectiles) {
  for (const shot of projectiles) {
    if (shot.delay > 0) continue;
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(shot.angle);
    PROJECTILES[shot.kind](ctx, shot);
    ctx.restore();
  }
}

/** Phần nằm dưới chân quái: vòng ngắm oanh tạc. */
export function paintGroundMarks(ctx, actions) {
  for (const action of actions) {
    if (action.kind !== "bombard") continue;
    const { x, y } = action.aim;
    const lock = Math.min(1, action.time / 0.6);
    const radius = action.radius * (1.6 - 0.6 * lock);
    ctx.strokeStyle = "#ff4d6d";
    ctx.fillStyle = "rgb(255 77 109 / 0.14)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([22, 14]);
    ctx.lineDashOffset = -action.time * 90;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 2 + action.time;
      ctx.moveTo(x + Math.cos(angle) * radius * 0.7, y + Math.sin(angle) * radius * 0.7);
      ctx.lineTo(x + Math.cos(angle) * radius * 1.15, y + Math.sin(angle) * radius * 1.15);
    }
    ctx.stroke();
  }
}

export function paintUltimates(ctx, state, time) {
  for (const action of state.actions) {
    if (action.kind === "comet" && action.launched) {
      for (let i = 4; i > 0; i -= 1) glow(ctx, action.x, action.y + i * 60, action.radius * (1 - i * 0.14), "#38bdf8", 0.45);
      glow(ctx, action.x, action.y, action.radius * 1.35, "#7dd3fc");
      disc(ctx, action.x, action.y, action.radius * 0.36, "#ffffff");
    } else if (action.kind === "bombard" && action.time > 0.45) {
      for (let i = 0; i < 4; i += 1) {
        const fall = (action.time * 2.6 + i * 0.27) % 1;
        const x = action.aim.x + Math.sin(i * 2.4 + Math.floor(action.time * 2.6 + i * 0.27)) * action.radius * 0.7;
        const y = action.aim.y - (1 - fall) * 420;
        glow(ctx, x, y - 26, 24, "#fb923c", 0.9);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillRect(x - 6, y - 20, 12, 30);
        disc(ctx, x, y + 10, 6, "#f43f5e");
      }
    } else if (action.kind === "dragon" && action.landed && action.time < 4.2) {
      const { x, y } = action.aim;
      glow(ctx, x, y, action.radius * 1.1, "#4ade80", 0.3);
      for (let i = 0; i < 6; i += 1) {
        const angle = time * 4.5 + (i * Math.PI) / 3;
        ctx.save();
        ctx.translate(x + Math.cos(angle) * action.radius * 0.8, y + Math.sin(angle) * action.radius * 0.55);
        ctx.rotate(angle + Math.PI / 2);
        bambooStick(ctx, 92, 18);
        ctx.restore();
      }
    } else if (action.kind === "beam" && action.time > 0.25) {
      const { x } = action.aim;
      const muzzle = 800 - 80;
      if (!action.fired) {
        const charge = Math.min(1, (action.time - 0.25) / 0.3);
        glow(ctx, x, muzzle, 30 + charge * 80, "#60a5fa");
      } else {
        const fade = Math.min(1, (1.3 - action.time) / 0.25);
        const half = action.halfWidth * (0.85 + Math.sin(time * 40) * 0.08) * Math.max(0, fade);
        const gradient = ctx.createLinearGradient(x - half, 0, x + half, 0);
        gradient.addColorStop(0, "transparent");
        gradient.addColorStop(0.28, "#3b82f6");
        gradient.addColorStop(0.5, "#ffffff");
        gradient.addColorStop(0.72, "#3b82f6");
        gradient.addColorStop(1, "transparent");
        ctx.fillStyle = gradient;
        ctx.fillRect(x - half, 0, half * 2, muzzle);
        glow(ctx, x, muzzle, half * 2, "#93c5fd", Math.max(0, fade));
      }
    }
  }
}

const EFFECTS = {
  spark(ctx, fx, t) {
    glow(ctx, fx.x, fx.y, 22 + t * 40, fx.color, 1 - t);
  },
  explosion(ctx, fx, t) {
    glow(ctx, fx.x, fx.y, fx.radius * (0.6 + t), "#fb923c", 1 - t);
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < 12; i += 1) {
      const angle = fx.seed + i * 0.524;
      const reach = fx.radius * (0.3 + t * (1 + (i % 3) * 0.3));
      disc(ctx, fx.x + Math.cos(angle) * reach, fx.y + Math.sin(angle) * reach, 7 * (1 - t) + 2, i % 2 ? "#fde047" : "#ef4444");
    }
    ctx.globalAlpha = 1;
  },
  blast(ctx, fx, t) {
    EFFECTS.explosion(ctx, fx, t);
  },
  crumbs(ctx, fx, t) {
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < 16; i += 1) {
      const angle = fx.seed + i * 0.393;
      const reach = fx.radius * t * (0.5 + (i % 4) * 0.2);
      disc(ctx, fx.x + Math.cos(angle) * reach, fx.y + Math.sin(angle) * reach + t * t * 60, 9 - (i % 3) * 2, i % 3 ? "#fffbeb" : "#d97706");
    }
    ctx.globalAlpha = 1;
  },
  shockwave(ctx, fx, t) {
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = fx.color;
    ctx.lineWidth = 10 * (1 - t) + 2;
    ctx.beginPath();
    ctx.arc(fx.x, fx.y, fx.radius * t, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },
  pickup(ctx, fx, t) {
    glow(ctx, fx.x, fx.y - t * 110, 36, "#facc15", 1 - t * t);
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = "#1f2937";
    ctx.font = "900 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+", fx.x, fx.y - t * 110);
    ctx.globalAlpha = 1;
  },
};

export function paintEffects(ctx, effects) {
  for (const fx of effects) EFFECTS[fx.kind](ctx, fx, Math.min(1, fx.age / fx.life));
}

/** Tinh thể băng phủ lên con quái đang bị đóng băng. */
export function paintIce(ctx, x, y, size, seed) {
  glow(ctx, x, y, size * 0.75, "#bae6fd", 0.5);
  ctx.fillStyle = "rgb(224 242 254 / 0.75)";
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    const angle = seed + i * 1.05;
    const cx = x + Math.cos(angle) * size * 0.38;
    const cy = y + Math.sin(angle) * size * 0.38;
    const length = size * (0.12 + (i % 3) * 0.04);
    ctx.beginPath();
    ctx.moveTo(cx, cy - length);
    ctx.lineTo(cx + length * 0.4, cy);
    ctx.lineTo(cx, cy + length);
    ctx.lineTo(cx - length * 0.4, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
