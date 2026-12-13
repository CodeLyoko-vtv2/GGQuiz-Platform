// Vẽ vùng cảnh báo, tường gió, đạn, lốc xoáy và hiệu ứng ngắn (tọa độ sân).

const TAU = Math.PI * 2;
const DANGER = { blade: "74, 222, 128", shade: "239, 68, 68", other: "251, 146, 60" };

function ring(ctx, x, y, radius, color, width, squash = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * squash, 0, 0, TAU);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Vùng cảnh báo đậm dần theo thời gian còn lại của chiêu. */
export function paintTelegraph(ctx, enemy) {
  const { action } = enemy;
  if (!action) return;
  const ratio = Math.min(1, action.t / action.duration);
  const rgb = DANGER[enemy.kind] || DANGER.other;
  const fill = (path) => {
    ctx.beginPath();
    path(1);
    ctx.fillStyle = `rgba(${rgb}, 0.18)`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    path(ratio);
    ctx.fillStyle = `rgba(${rgb}, 0.28)`;
    ctx.fill();
  };

  if (action.type === "burst" || action.type === "slam") {
    fill((scale) => ctx.arc(enemy.x, enemy.y, action.radius * scale, 0, TAU));
  } else if (action.type === "sweep") {
    fill((scale) => {
      ctx.moveTo(enemy.x, enemy.y);
      ctx.arc(enemy.x, enemy.y, action.radius * scale, action.angle - action.half, action.angle + action.half);
      ctx.closePath();
    });
  } else if (action.type === "waves") {
    for (const angle of action.angles) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      ctx.rotate(angle);
      fill((scale) => {
        ctx.moveTo(0, -10);
        ctx.lineTo(action.length * scale, (-action.width / 2) * scale);
        ctx.lineTo(action.length * scale, (action.width / 2) * scale);
        ctx.lineTo(0, 10);
        ctx.closePath();
      });
      ctx.restore();
    }
  } else if (action.type === "line") {
    const length = Math.hypot(action.to.x - enemy.x, action.to.y - enemy.y);
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(Math.atan2(action.to.y - enemy.y, action.to.x - enemy.x));
    fill((scale) => ctx.rect(0, -action.width / 2, length * scale, action.width));
    ctx.restore();
  } else if (action.type !== "triple") {
    ring(ctx, enemy.x, enemy.y, 44 - ratio * 22, `rgba(${rgb}, 0.9)`, 3, 0.6);
  }
}

export function paintWall(ctx, wall, time) {
  const { a, b } = wall;
  const fade = Math.min(1, wall.t / 0.6);
  const normal = { x: Math.cos(wall.angle), y: Math.sin(wall.angle) };
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.lineCap = "round";
  [
    [34, "rgba(125, 249, 255, 0.18)"],
    [16, "rgba(165, 243, 252, 0.45)"],
    [5, "rgba(255, 255, 255, 0.95)"],
  ].forEach(([width, color]) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  });
  // Các dải gió bốc lên dọc tường
  ctx.strokeStyle = "rgba(207, 250, 254, 0.8)";
  ctx.lineWidth = 3;
  for (let i = 0; i <= 10; i += 1) {
    const x = a.x + ((b.x - a.x) * i) / 10;
    const y = a.y + ((b.y - a.y) * i) / 10;
    const rise = ((time * 90 + i * 17) % 70) - 20;
    ctx.beginPath();
    ctx.moveTo(x - normal.x * 8, y - rise);
    ctx.quadraticCurveTo(x + normal.x * 18, y - rise - 18, x, y - rise - 36);
    ctx.stroke();
  }
  ctx.restore();
}

function paintTornado(ctx, { x, y, radius }, time) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 7; i += 1) {
    const height = i * 26;
    const width = radius * (0.35 + i * 0.13);
    const sway = Math.sin(time * 14 + i) * 9;
    ctx.beginPath();
    ctx.ellipse(sway, -height, width, width * 0.28, 0, time * 11 + i, time * 11 + i + TAU * 0.78);
    ctx.strokeStyle = `rgba(${i % 2 ? "165, 243, 252" : "255, 255, 255"}, ${0.9 - i * 0.07})`;
    ctx.lineWidth = 8 - i * 0.6;
    ctx.stroke();
  }
  ctx.restore();
}

export function paintProjectile(ctx, projectile, time) {
  const { x, y, radius, kind } = projectile;
  if (kind === "tornado") {
    paintTornado(ctx, projectile, time);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (kind === "orb") {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.8);
    glow.addColorStop(0, "#fff7d6");
    glow.addColorStop(0.35, "#fb923c");
    glow.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.8, 0, TAU);
    ctx.fill();
  } else if (kind === "wave") {
    ctx.rotate(Math.atan2(projectile.vy, projectile.vx));
    ctx.beginPath();
    ctx.moveTo(radius * 0.4, -radius);
    ctx.quadraticCurveTo(radius * 1.7, 0, radius * 0.4, radius);
    ctx.quadraticCurveTo(radius * 0.8, 0, radius * 0.4, -radius);
    ctx.fillStyle = "rgba(134, 239, 172, 0.92)";
    ctx.shadowColor = "#22c55e";
    ctx.shadowBlur = 18;
    ctx.fill();
  } else {
    ctx.rotate(time * 9);
    ctx.lineCap = "round";
    ctx.shadowColor = "#ef4444";
    ctx.shadowBlur = 18;
    for (const [width, color] of [[16, "#7f1d1d"], [6, "#fca5a5"]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(-radius, 0);
      ctx.lineTo(radius, 0);
      ctx.moveTo(0, -radius);
      ctx.lineTo(0, radius);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ---------- Hiệu ứng ngắn: { type, t, duration, ... } ---------- */

function jagged(ctx, from, to) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y - 40);
  for (let i = 1; i < 6; i += 1) {
    const ratio = i / 6;
    ctx.lineTo(
      from.x + (to.x - from.x) * ratio + (Math.random() - 0.5) * 34,
      from.y - 40 + (to.y - from.y) * ratio + (Math.random() - 0.5) * 34
    );
  }
  ctx.lineTo(to.x, to.y - 40);
}

const EFFECTS = {
  slash(ctx, effect, ratio) {
    ctx.translate(effect.x, effect.y - 50);
    ctx.rotate(effect.angle);
    const reach = effect.size * (0.5 + ratio * 0.7);
    ctx.beginPath();
    ctx.moveTo(-reach, 0);
    ctx.quadraticCurveTo(0, -reach * 0.32 * (1 - ratio), reach, 0);
    ctx.quadraticCurveTo(0, -reach * 0.08, -reach, 0);
    ctx.fillStyle = effect.color;
    ctx.shadowColor = effect.glow;
    ctx.shadowBlur = 22;
    ctx.fill();
  },
  lightning(ctx, effect) {
    ctx.shadowColor = "#60a5fa";
    ctx.shadowBlur = 20;
    for (const [width, color] of [[9, "rgba(96, 165, 250, 0.7)"], [3, "#eff6ff"]]) {
      jagged(ctx, effect.from, effect.to);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  },
  shock(ctx, effect, ratio) {
    ring(ctx, effect.x, effect.y, 20 + effect.size * ratio, effect.color, 14 * (1 - ratio) + 2, 0.7);
  },
  trail(ctx, effect) {
    ctx.beginPath();
    ctx.moveTo(effect.from.x, effect.from.y - 45);
    ctx.lineTo(effect.to.x, effect.to.y - 45);
    ctx.lineCap = "round";
    ctx.lineWidth = effect.width;
    ctx.strokeStyle = effect.color;
    ctx.stroke();
  },
  text(ctx, effect, ratio) {
    ctx.font = `800 ${effect.size}px ${effect.font}`;
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.strokeText(effect.text, effect.x, effect.y - ratio * 60);
    ctx.fillStyle = effect.color;
    ctx.fillText(effect.text, effect.x, effect.y - ratio * 60);
  },
  spark(ctx, effect, ratio) {
    ctx.fillStyle = effect.color;
    for (let i = 0; i < 10; i += 1) {
      const angle = (TAU * i) / 10 + effect.seed;
      const reach = 14 + ratio * effect.size;
      ctx.fillRect(effect.x + Math.cos(angle) * reach - 3, effect.y - 30 + Math.sin(angle) * reach - 3, 6, 6);
    }
  },
  marker(ctx, effect, ratio) {
    // Điểm đến: ba mũi nhọn khép dần vào một vòng tròn
    ring(ctx, effect.x, effect.y, 16, "#4ade80", 3, 0.6);
    ctx.fillStyle = "#4ade80";
    const gap = 44 - ratio * 30;
    for (let i = 0; i < 3; i += 1) {
      const angle = (TAU * i) / 3 - Math.PI / 2;
      ctx.save();
      ctx.translate(effect.x + Math.cos(angle) * gap, effect.y + Math.sin(angle) * gap * 0.6);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(8, -9);
      ctx.lineTo(8, 9);
      ctx.fill();
      ctx.restore();
    }
  },
};

export function paintEffect(ctx, effect) {
  const ratio = Math.min(1, effect.t / effect.duration);
  ctx.save();
  ctx.globalAlpha = 1 - ratio * ratio;
  EFFECTS[effect.type](ctx, effect, ratio);
  ctx.restore();
}
