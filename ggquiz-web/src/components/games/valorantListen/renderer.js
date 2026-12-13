// Sân đấu Canvas: camera (nghiêng người, nhảy, ống ngắm), kẻ địch, khung mục tiêu và khẩu súng.
import { createEffects, drawScreenEffects } from "./effects";
import { drawGun, drawMuzzleFlash, placeGun } from "./viewmodel";

/** Ba vị trí chiến thuật trên nền: điểm đặt chân [x, y] và chiều cao, theo tỉ lệ ảnh nền. */
const LANES = [
  { far: [0.215, 0.665, 0.2], near: [0.275, 0.86, 0.45], pan: -0.85 }, // trái hành lang
  { far: [0.615, 0.625, 0.17], near: [0.535, 0.85, 0.43], pan: 0 }, // bậc thềm giữa
  { far: [0.83, 0.67, 0.21], near: [0.735, 0.85, 0.44], pan: 0.85 }, // bên phải thùng Radianite
];
export const panOfLane = (lane) => LANES[lane]?.pan ?? 0;

const OVERSCAN = 1.1;
const JUMP_SECONDS = 0.55;
const PANEL = "rgba(11,18,28,0.85)";

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const approach = (value, target, delta, speed) => value + (target - value) * Math.min(1, delta * speed);

/** Bóng đặc một màu của sprite, dùng cho viền sáng và chớp trắng. */
function silhouette(sprite, color, spread = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = sprite.width + spread * 2;
  canvas.height = sprite.height + spread * 2;
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < (spread ? 12 : 1); i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.drawImage(sprite, spread + Math.cos(angle) * spread, spread + Math.sin(angle) * spread);
  }
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export function createRenderer(canvas, sprites, { onLand } = {}) {
  const ctx = canvas.getContext("2d");
  const effects = createEffects();
  const enemySprites = Object.fromEntries(
    ["striker", "sentinel"].map((type) => {
      const sprite = sprites[`enemy-${type}`];
      const spread = Math.round(sprite.height * 0.018);
      return [type, { sprite, spread, glow: silhouette(sprite, "#6f7dff", spread), white: silhouette(sprite, "#ffffff") }];
    })
  );
  let width = 1;
  let height = 1;
  let colors = null;
  let time = 0;
  const camera = { step: 0, x: 0, pointer: 0, ads: 0, aiming: false, jump: null, lower: 0, lowered: false };
  const gunFx = { recoil: 0, flash: 0, reload: 0, snap: 0, snapAt: null };
  const screen = { white: 0, hurt: 0, shake: 0 };
  // Vị trí đã vẽ của từng địch: dùng cho bấm chuột, đường đạn và hiệu ứng gục
  let placed = new Map();
  let lastFocus = null;

  function readColors() {
    const style = getComputedStyle(canvas);
    const value = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
    return {
      accent: value("--gg-accent", "#ff4655"),
      accent2: value("--gg-accent-2", "#18e0b8"),
      font: value("--gg-font-display", "sans-serif"),
    };
  }

  function resize(nextWidth, nextHeight) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = nextWidth;
    height = nextHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    colors = readColors();
  }

  /** Khung nền phủ kín sân, dư một ít để nghiêng người và nhảy không lộ mép. */
  function backdrop() {
    const image = sprites["arena-bg"];
    const scale = Math.max(width / image.width, height / image.height) * OVERSCAN;
    const w = image.width * scale;
    const h = image.height * scale;
    return { image, x: (width - w) / 2, y: (height - h) * 0.65, w, h };
  }

  /** Phép chiếu của khung hình: trả về hàm đổi tọa độ sân sang tọa độ canvas và hệ số phóng. */
  function projection(target) {
    const zoom = 1 + 0.25 * camera.ads;
    const goal = target || [width / 2, height / 2];
    const fx = lerp(width / 2, clamp(goal[0], width / (2 * zoom), width - width / (2 * zoom)), camera.ads);
    const fy = lerp(height / 2, clamp(goal[1], height / (2 * zoom), height - height / (2 * zoom)), camera.ads);
    const shake = () => (Math.random() - 0.5) * screen.shake * 16;
    const dx = shake();
    const dy = shake();
    return { zoom, at: (x, y) => [(x - fx) * zoom + width / 2 + dx, (y - fy) * zoom + height / 2 + dy] };
  }

  function worldEnemy(enemy, bg, offset, jumpY) {
    const lane = LANES[enemy.lane];
    const progress = enemy.armed ? clamp(1 - enemy.left / enemy.limit, 0, 1) : 0;
    const mix = (i) => lerp(lane.far[i], lane.near[i], progress);
    const size = mix(2) * bg.h;
    // Vừa đi vừa lách trái phải để ẩn nấp; đứng yên thì chỉ nhún theo nhịp thở
    const weave = enemy.armed ? Math.sin(enemy.age * 1.4 + enemy.id) * size * 0.09 * (1 - progress) : 0;
    const bob = Math.abs(Math.sin(enemy.age * (enemy.armed ? 5 : 2))) * size * 0.012;
    const x = clamp(bg.x + mix(0) * bg.w + weave + offset, size * 0.34, width - size * 0.34);
    const y = Math.min(bg.y + mix(1) * bg.h, height * 0.97) - bob + jumpY;
    return { x, y, size, appear: Math.min(1, (enemy.age + 0.05) / 0.4) };
  }

  function drawEnemy(enemy, place, state) {
    const art = enemySprites[enemy.type];
    const w = (place.height * art.sprite.width) / art.sprite.height;
    const left = place.x - w / 2;
    const top = place.y - place.height;
    ctx.save();
    ctx.globalAlpha = place.appear;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(place.x, place.y, w * 0.42, place.height * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    if (state.sonar > 0) {
      const spread = (art.spread * place.height) / art.sprite.height;
      ctx.globalAlpha = 0.65 + Math.sin(time * 9) * 0.25;
      ctx.drawImage(art.glow, left - spread, top - spread, w + spread * 2, place.height + spread * 2);
      ctx.globalAlpha = place.appear;
    }
    ctx.drawImage(art.sprite, left, top, w, place.height);
    ctx.restore();
    return { left, top, width: w, height: place.height };
  }

  function drawSpeaker(x, y, size, active) {
    ctx.fillStyle = active ? colors.accent2 : "#ece8e1";
    ctx.strokeStyle = ctx.fillStyle;
    ctx.beginPath();
    ctx.moveTo(x - size, y - size * 0.4);
    ctx.lineTo(x - size * 0.4, y - size * 0.4);
    ctx.lineTo(x + size * 0.15, y - size);
    ctx.lineTo(x + size * 0.15, y + size);
    ctx.lineTo(x - size * 0.4, y + size * 0.4);
    ctx.lineTo(x - size, y + size * 0.4);
    ctx.fill();
    ctx.lineWidth = 1.8;
    for (const radius of [0.55, 1]) {
      ctx.beginPath();
      ctx.arc(x + size * 0.25, y, size * radius, -0.8, 0.8);
      ctx.stroke();
    }
  }

  /** Khung mục tiêu trên đầu địch: nút nghe lại, sóng âm, lượt nghe và thanh thời gian (không hiện chữ đáp án). */
  function drawBadge(enemy, place, view, locked, state) {
    const unit = clamp(height / 650, 0.75, 1.1);
    const w = 132 * unit;
    const h = 42 * unit;
    const x = clamp(place.x - w / 2, 4, width - w - 4);
    const y = clamp(place.top - h - 8, 4, height - h - 4);
    ctx.save();
    ctx.globalAlpha = place.appear;
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = locked ? 2.5 : 1;
    ctx.strokeStyle = locked ? colors.accent : "rgba(236,232,225,0.35)";
    ctx.strokeRect(x, y, w, h);

    const speaking = view.speakingId === enemy.id;
    drawSpeaker(x + 18 * unit, y + h * 0.42, 8 * unit, speaking);
    ctx.fillStyle = speaking ? colors.accent2 : "rgba(236,232,225,0.55)";
    for (let i = 0; i < 9; i += 1) {
      const level = speaking ? 0.25 + Math.abs(Math.sin(time * 11 + i * 1.7)) * 0.75 : 0.22 + (i % 3) * 0.1;
      const bar = h * 0.5 * level;
      ctx.fillRect(x + (40 + i * 8) * unit, y + h * 0.42 - bar / 2, 4 * unit, bar);
    }
    if (Number.isFinite(enemy.replays)) {
      ctx.fillStyle = "#ece8e1";
      ctx.font = `700 ${12 * unit}px ${colors.font}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(`×${enemy.replays}`, x + w - 6 * unit, y + h * 0.42);
    }

    const ratio = enemy.armed ? clamp(enemy.left / enemy.limit, 0, 1) : 1;
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(x + 4, y + h - 8 * unit, w - 8, 4 * unit);
    ctx.fillStyle = !enemy.armed ? "#8b97a5" : ratio > 0.5 ? colors.accent2 : ratio > 0.25 ? "#ffc266" : colors.accent;
    ctx.fillRect(x + 4, y + h - 8 * unit, (w - 8) * ratio, 4 * unit);

    const hint = state.sonar > 0 ? view.hintOf(enemy) : "";
    if (hint) {
      ctx.font = `700 ${13 * unit}px ${colors.font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const hintWidth = Math.min(width - 8, ctx.measureText(hint).width + 16);
      const hx = clamp(place.x, hintWidth / 2 + 4, width - hintWidth / 2 - 4);
      const hy = y >= 28 ? y - 14 : y + h + 14;
      ctx.fillStyle = "rgba(44,30,110,0.92)";
      ctx.fillRect(hx - hintWidth / 2, hy - 11, hintWidth, 22);
      ctx.fillStyle = "#d9fbff";
      ctx.fillText(hint, hx, hy, hintWidth - 10);
    }
    ctx.restore();
    return { x, y, width: w, height: h, speakWidth: 34 * unit };
  }

  function drawLock(place) {
    const size = Math.min(22, place.height * 0.1);
    const left = place.left - 4;
    const right = place.left + place.width + 4;
    const top = place.top;
    const bottom = place.top + place.height;
    ctx.save();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 2.5;
    for (const [x, y, dx, dy] of [[left, top, 1, 1], [right, top, -1, 1], [left, bottom, 1, -1], [right, bottom, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * size, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * size);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStun(place) {
    ctx.save();
    ctx.fillStyle = "#ffe27a";
    ctx.font = `700 ${clamp(place.height * 0.09, 14, 26)}px sans-serif`;
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i += 1) {
      const angle = time * 4 + (i * Math.PI * 2) / 3;
      ctx.fillText("✦", place.x + Math.cos(angle) * place.width * 0.3, place.top + place.height * 0.06 + Math.sin(angle) * 8);
    }
    ctx.restore();
  }

  function drawSight(head) {
    ctx.save();
    if (camera.ads > 0.5) {
      // Vòng ngắm holographic đặt trên đầu mục tiêu
      const [x, y] = head || [width / 2, height / 2];
      ctx.globalAlpha = (camera.ads - 0.5) * 2;
      ctx.strokeStyle = colors.accent2;
      ctx.fillStyle = colors.accent2;
      ctx.shadowColor = colors.accent2;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i += 1) {
        const angle = (i * Math.PI) / 2 + time * 0.6;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * 38, y + Math.sin(angle) * 38);
        ctx.lineTo(x + Math.cos(angle) * 50, y + Math.sin(angle) * 50);
        ctx.stroke();
      }
    } else {
      // Tâm ngắm nhảy vào đầu địch khi bắn rồi trở về giữa màn
      const pull = head || gunFx.snapAt ? Math.min(1, gunFx.snap * 2) : 0;
      const goal = gunFx.snapAt || head || [width / 2, height / 2];
      const x = lerp(width / 2, goal[0], pull);
      const y = lerp(height / 2, goal[1], pull);
      ctx.strokeStyle = pull ? colors.accent : "#ffffff";
      ctx.lineWidth = 2;
      ctx.shadowColor = "rgba(0,0,0,0.8)";
      ctx.shadowBlur = 3;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        ctx.beginPath();
        ctx.moveTo(x + dx * 5, y + dy * 5);
        ctx.lineTo(x + dx * 12, y + dy * 12);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  const headOf = (place) => [place.x, place.top + place.height * 0.13];

  function step(delta, state, reloadSeconds) {
    time += delta;
    camera.x = approach(camera.x, camera.step, delta, 8);
    camera.ads = approach(camera.ads, camera.aiming && !camera.lowered ? 1 : 0, delta, 12);
    camera.lower = approach(camera.lower, camera.lowered ? 1 : 0, delta, 7);
    if (camera.jump !== null) {
      camera.jump += delta / JUMP_SECONDS;
      if (camera.jump >= 1) {
        camera.jump = null;
        onLand?.();
      }
    }
    gunFx.recoil = Math.max(0, gunFx.recoil - delta * 4.5);
    gunFx.flash = Math.max(0, gunFx.flash - delta);
    gunFx.snap = Math.max(0, gunFx.snap - delta * 2.2);
    if (!gunFx.snap) gunFx.snapAt = null;
    gunFx.reload = state.reload > 0 ? 1 - state.reload / reloadSeconds : 0;
    screen.white = Math.max(0, screen.white - delta * 0.55);
    screen.hurt = Math.max(0, screen.hurt - delta * 1.4);
    screen.shake = Math.max(0, screen.shake - delta * 3.5);
    effects.update(delta);
  }

  /** `view`: { speakingId, hintOf(enemy), reloadSeconds }. `delta` = 0 khi tạm dừng (chỉ vẽ lại). */
  function draw(state, view, delta = 0) {
    step(delta, state, view.reloadSeconds);
    const bg = backdrop();
    const jumpY = camera.jump === null ? 0 : 4 * camera.jump * (1 - camera.jump) * height * 0.055;
    const offset = -camera.x * width * 0.045 - camera.pointer * width * 0.006;

    const world = state.enemies.map((enemy) => ({ enemy, spot: worldEnemy(enemy, bg, offset * 1.45, jumpY) }));
    const focus = world.find((item) => item.enemy.id === state.focusId);
    if (focus) lastFocus = [focus.spot.x, focus.spot.y - focus.spot.size * 0.87];
    const view3d = projection(lastFocus);

    const [bgX, bgY] = view3d.at(bg.x + offset, bg.y + jumpY);
    ctx.drawImage(bg.image, bgX, bgY, bg.w * view3d.zoom, bg.h * view3d.zoom);

    const next = new Map();
    // Địch ở xa vẽ trước
    for (const { enemy, spot } of [...world].sort((a, b) => a.spot.y - b.spot.y)) {
      const [x, y] = view3d.at(spot.x, spot.y);
      const place = { x, y, height: spot.size * view3d.zoom, appear: spot.appear };
      const rect = drawEnemy(enemy, place, state);
      next.set(enemy.id, { ...rect, x, y, appear: spot.appear, type: enemy.type });
    }
    effects.drawGhosts(ctx);
    for (const { enemy } of world) {
      const place = next.get(enemy.id);
      const locked = enemy.id === state.focusId;
      if (locked) drawLock(place);
      if (state.flash > 0) drawStun(place);
      place.badge = drawBadge(enemy, place, view, locked, state);
    }
    placed = next;
    effects.drawRings(ctx, width, height);

    const gunSprite = sprites["rifle-viewmodel"];
    const gun = placeGun(gunSprite, width, height, {
      time,
      sway: -camera.x,
      ads: camera.ads,
      recoil: gunFx.recoil,
      lower: camera.lower,
      reload: gunFx.reload,
      lift: camera.jump === null ? 0 : Math.sin(Math.PI * camera.jump) * height * 0.03,
    });
    effects.drawShots(ctx);
    drawGun(ctx, gunSprite, gun);
    if (gunFx.flash > 0) drawMuzzleFlash(ctx, gun.muzzle, gun.height * 0.2, gunFx.flash / 0.09);
    effects.drawCards(ctx);
    const target = state.focusId === null ? null : next.get(state.focusId);
    if (!camera.lowered) drawSight(target ? headOf(target) : null);
    drawScreenEffects(ctx, width, height, { white: screen.white, hurt: screen.hurt, shield: state.blocking });
    return gun;
  }

  let gunPlace = null;

  return {
    resize,
    draw(state, view, delta) {
      gunPlace = draw(state, view, delta);
    },
    /** Địch gục: xả đạn vào đầu, ngã xuống và lá bài bay về bộ bài. */
    kill(id) {
      const place = placed.get(id);
      if (!place || !gunPlace) return;
      const head = headOf(place);
      const art = enemySprites[place.type];
      effects.burst(gunPlace.muzzle, head, "#ffb347");
      effects.impact(head, "#ffd27a", 26);
      effects.ghost({ sprite: art.sprite, white: art.white, x: place.x, y: place.y, height: place.height });
      effects.flyCard(sprites["card-back"], [place.x, place.top + place.height * 0.4], [width - 50, height - 40], Math.max(70, height * 0.16));
      gunFx.recoil = 1;
      gunFx.flash = 0.09;
      gunFx.snap = 1;
      gunFx.snapAt = head;
      placed.delete(id);
    },
    /** Bắn trượt. */
    miss() {
      if (!gunPlace) return;
      effects.burst(gunPlace.muzzle, [width * (0.35 + Math.random() * 0.3), height * 0.3], "#ffb347", 1);
      gunFx.recoil = 0.6;
      gunFx.flash = 0.07;
    },
    /** Địch nổ súng rồi lùi đi. */
    enemyFire(id, blocked) {
      const place = placed.get(id);
      if (place) {
        const from = [place.x, place.top + place.height * 0.35];
        effects.burst(from, [width / 2, height * 0.85], "#ff4655");
        effects.impact(from, "#ff7a85", 12);
      }
      screen.hurt = blocked ? 0 : 0.8;
      screen.shake = 1;
    },
    skill(id) {
      if (id === "sonar") effects.sonarPing();
      else if (id === "flash") screen.white = 1;
      else if (id === "storm") {
        for (const place of placed.values()) effects.burst([width / 2, height], headOf(place), "#ff6ec7", 1);
      }
    },
    strafe(direction) {
      camera.step = clamp(camera.step + direction, -1, 1);
    },
    jump() {
      if (camera.jump !== null) return false;
      camera.jump = 0;
      return true;
    },
    aim(on) {
      camera.aiming = on;
    },
    lower(on) {
      camera.lowered = on;
    },
    /** `x`: vị trí chuột theo chiều ngang, -1 … 1. */
    point(x) {
      camera.pointer = clamp(x, -1, 1);
    },
    hitTest(x, y) {
      const inside = (rect) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
      const list = [...placed].reverse();
      for (const [id, place] of list) {
        if (place.badge && inside(place.badge)) return { id, speak: x <= place.badge.x + place.badge.speakWidth };
      }
      for (const [id, place] of list) {
        if (inside({ x: place.left, y: place.top, width: place.width, height: place.height })) return { id, speak: false };
      }
      return null;
    },
  };
}
