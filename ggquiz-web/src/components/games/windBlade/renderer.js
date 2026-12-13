// Vẽ sân đấu: nền, vùng cảnh báo, nhân vật xếp theo chiều sâu, hiệu ứng và khung chữ.
import { paintEffect, paintProjectile, paintTelegraph, paintWall } from "./paintEffects";
import { measureLabel, paintLabel, placeLabels } from "./paintLabels";
import { readPalette, watchTheme } from "../bangbang/palette";
import { ULT } from "../../../domain/windBlade/config";
import { worldSize } from "../../../domain/windBlade/geometry";
import { t } from "../../../i18n";

const TAU = Math.PI * 2;
/** Cắt bớt rìa ảnh nền (bỏ cả dấu đóng ở góc ảnh tạo bằng AI). */
const INSET = 0.06;
/** Chiều cao khi vẽ (đơn vị sân) và hướng ảnh gốc đang nhìn (1: phải). */
const LOOKS = {
  hero: { sprite: "hero", height: 150, facing: -1 },
  melee: { sprite: "grunt-melee", height: 98, facing: 1 },
  caster: { sprite: "grunt-caster", height: 108, facing: 1 },
  blade: { sprite: "rival-blade", height: 180, facing: 1 },
  shade: { sprite: "rival-shade", height: 195, facing: 1 },
};
const COLOSSUS_HEIGHT = 340;

export function createRenderer(canvas, sprites) {
  const ctx = canvas.getContext("2d");
  let palette = readPalette();
  const stopWatching = watchTheme(() => {
    palette = readPalette();
  });
  let screen = { width: 1, height: 1, ratio: 1 };
  let view = { scale: 1, left: 0, top: 0 };
  let world = { width: 1600, height: 900 };
  let effects = [];
  let lunge = null;
  let shake = 0;
  let clock = 0;

  const add = (type, duration, data) => effects.push({ type, duration, t: 0, ...data });
  const text = (x, y, value, color, size = 30) => add("text", 1, { x, y, text: value, color, size, font: palette.fontDisplay });

  function resize(width, height) {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    screen = { width, height, ratio };
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    world = worldSize(width / height);
    const scale = Math.min(width / world.width, height / world.height);
    view = { scale, left: (width - world.width * scale) / 2, top: (height - world.height * scale) / 2 };
    return world;
  }

  const toWorld = (x, y) => ({ x: (x - view.left) / view.scale, y: (y - view.top) / view.scale });

  function paintBackground() {
    const image = sprites["arena-bg"];
    const sourceWidth = image.width * (1 - INSET * 2);
    const sourceHeight = image.height * (1 - INSET * 2);
    const cover = Math.max(screen.width / sourceWidth, screen.height / sourceHeight);
    const width = screen.width / cover;
    const height = screen.height / cover;
    ctx.drawImage(image, (image.width - width) / 2, (image.height - height) / 2, width, height, 0, 0, screen.width, screen.height);
    ctx.fillStyle = "rgba(6, 10, 16, 0.16)";
    ctx.fillRect(0, 0, screen.width, screen.height);
  }

  function shadow(x, y, radius) {
    ctx.beginPath();
    ctx.ellipse(x, y + 4, radius, radius * 0.36, 0, 0, TAU);
    ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
    ctx.fill();
  }

  function sprite(look, x, y, { face = 1, lift = 0, alpha = 1, glow = null, height = look.height }) {
    const image = sprites[look.sprite];
    const width = (image.width / image.height) * height;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y - lift);
    ctx.scale(face * look.facing, 1);
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 26;
    }
    ctx.drawImage(image, -width / 2, -height * 0.88, width, height);
    ctx.restore();
  }

  const liftOf = (enemy) => (enemy.airborne > 0 ? Math.min(1, enemy.airborne * 3) * 70 + Math.sin(clock * 9) * 6 : 0);

  function paintEnemy(enemy) {
    const look = LOOKS[enemy.kind];
    const lift = liftOf(enemy);
    shadow(enemy.x, enemy.y, look.height * 0.26);
    const bob = lift ? 0 : Math.abs(Math.sin(clock * 6 + enemy.id)) * 5;
    sprite(look, enemy.x, enemy.y, {
      face: enemy.face,
      lift: lift + bob,
      alpha: Math.min(1, enemy.age / 0.5),
      glow: enemy.flash > 0 ? "#ffffff" : null,
    });
  }

  /** Vòng gió tụ quanh chân theo số cộng dồn. */
  function paintStacks(state) {
    const { x, y } = state.hero;
    for (let i = 0; i < state.stacks; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y - 6 - i * 18, 62 - i * 8, 24 - i * 3, 0, clock * 7 + i * 2, clock * 7 + i * 2 + TAU * 0.65);
      ctx.strokeStyle = i ? "rgba(255, 255, 255, 0.9)" : "rgba(103, 232, 249, 0.9)";
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }

  function paintHero(state) {
    const { hero } = state;
    const hover = state.ult?.targets ? 120 : 0;
    shadow(hero.x, hero.y, 40);
    paintStacks(state);
    // Cú lướt chém chỉ là hình: nhoài về phía mục tiêu rồi thu lại
    const push = lunge ? Math.sin((lunge.t / 0.22) * Math.PI) : 0;
    const x = hero.x + (lunge ? lunge.dx * push : 0);
    const y = hero.y + (lunge ? lunge.dy * push : 0);
    const moving = hero.target || hero.dash;
    const bob = moving ? Math.abs(Math.sin(clock * 11)) * 7 : Math.sin(clock * 2.4) * 2;
    if (hero.dash) {
      const { from } = hero.dash;
      for (const step of [0.25, 0.5, 0.75]) {
        sprite(LOOKS.hero, from.x + (x - from.x) * step, from.y + (y - from.y) * step, { face: hero.face, alpha: step * 0.45 });
      }
    }
    sprite(LOOKS.hero, x, y, {
      face: hero.face,
      lift: hover + bob,
      glow: hero.flash > 0 ? "#ef4444" : hero.dash ? "#67e8f9" : null,
    });
    if (hero.stun > 0) {
      ctx.fillStyle = "#fde047";
      for (let i = 0; i < 3; i += 1) {
        const angle = clock * 6 + (TAU * i) / 3;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * 30, y - 148 + Math.sin(angle) * 9, 6, 0, TAU);
        ctx.fill();
      }
    }
  }

  function paintReticle(enemy) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y + 2);
    ctx.scale(1, 0.55);
    ctx.rotate(clock * 3);
    ctx.strokeStyle = "#3ee8c8";
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, 54, (TAU * i) / 3, (TAU * i) / 3 + 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  function paintColossus(ult) {
    const ratio = Math.min(1, ult.t / ULT.charge);
    const eased = ratio * ratio;
    const x = ult.from.x + (ult.center.x - ult.from.x) * eased;
    const y = ult.from.y + (ult.center.y - ult.from.y) * eased + 40;
    shadow(x, y, 110);
    sprite({ sprite: "ally-colossus", facing: 1 }, x, y, {
      face: ult.from.x < ult.center.x ? 1 : -1,
      lift: Math.sin(ratio * Math.PI) * 130,
      height: COLOSSUS_HEIGHT,
      glow: "#fb923c",
      alpha: ult.targets ? Math.max(0, 1 - (ult.t - ULT.charge) / 0.7) : 1,
    });
  }

  function labelAnchor(enemy) {
    const top = enemy.y - LOOKS[enemy.kind].height * 0.88 - liftOf(enemy) - 6;
    return { x: view.left + enemy.x * view.scale, y: view.top + top * view.scale };
  }

  function paintNames(state, info) {
    ctx.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    const compact = screen.width < 640;
    const labels = state.enemies.map((enemy) => ({
      ...measureLabel(ctx, { enemy, view: info, palette, compact }),
      anchor: labelAnchor(enemy),
    }));
    // Khung đang khóa vẽ sau cùng để nằm trên
    const placed = placeLabels(labels, screen).sort((a, b) => (a.enemy.id === state.lockId) - (b.enemy.id === state.lockId));
    for (const label of placed) {
      const locked = label.enemy.id === state.lockId;
      const nudge = locked && info.wrong ? Math.sin(clock * 70) * 4 : 0;
      paintLabel(ctx, label, { x: label.x + nudge, y: label.y }, { palette, locked, wrong: info.wrong });
    }
  }

  function draw(state, info, delta) {
    clock += delta;
    shake = Math.max(0, shake - delta * 2.4);
    if (lunge && (lunge.t += delta) > 0.22) lunge = null;
    effects = effects.filter((effect) => (effect.t += delta) < effect.duration);

    ctx.setTransform(screen.ratio, 0, 0, screen.ratio, 0, 0);
    paintBackground();
    const jitter = () => (Math.random() - 0.5) * shake * 26;
    ctx.translate(view.left + jitter(), view.top + jitter());
    ctx.scale(view.scale, view.scale);

    for (const enemy of state.enemies) paintTelegraph(ctx, enemy);
    if (state.wall) paintWall(ctx, state.wall, clock);
    const locked = state.enemies.find((enemy) => enemy.id === state.lockId);
    if (locked) paintReticle(locked);

    const inUlt = (enemy) => state.ult?.targets?.includes(enemy.id);
    const actors = [
      ...state.enemies.filter((enemy) => !inUlt(enemy)).map((enemy) => ({ y: enemy.y, paint: () => paintEnemy(enemy) })),
      ...(state.ult ? [] : [{ y: state.hero.y, paint: () => paintHero(state) }]),
    ].sort((a, b) => a.y - b.y);
    for (const actor of actors) actor.paint();
    for (const projectile of state.projectiles) paintProjectile(ctx, projectile, clock);

    // Chiêu cuối: cả sân tối đi, chỉ nhân vật, Cự Thạch và địch bị hất tung còn sáng
    if (state.ult) {
      ctx.fillStyle = "rgba(4, 8, 18, 0.55)";
      ctx.fillRect(-200, -200, world.width + 400, world.height + 400);
      paintColossus(state.ult);
      for (const enemy of state.enemies) if (inUlt(enemy)) paintEnemy(enemy);
      paintHero(state);
    }
    for (const effect of effects) paintEffect(ctx, effect);
    paintNames(state, info);
  }

  /** Sự kiện của trận -> hiệu ứng hình. */
  function event(item, state) {
    const { hero } = state;
    switch (item.type) {
      case "strike": {
        const angle = Math.atan2(item.y - hero.y, item.x - hero.x);
        const reach = Math.min(90, Math.hypot(item.x - hero.x, item.y - hero.y) * 0.4);
        lunge = { t: 0, dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach };
        add("trail", 0.22, { from: hero, to: { x: item.x, y: item.y }, width: 7, color: "rgba(103, 232, 249, 0.8)" });
        add("slash", 0.3, { x: item.x, y: item.y, angle: angle + 1.1, size: 90, color: "#f8fdff", glow: "#22d3ee" });
        break;
      }
      case "kill":
        add("spark", 0.5, { x: item.x, y: item.y, size: item.boss ? 130 : 60, color: "#fde68a", seed: item.id });
        text(item.x, item.y - 90, `+${item.gold}`, "#fcd34d", item.boss ? 44 : 28);
        break;
      case "tornado":
        add("shock", 0.4, { x: hero.x, y: hero.y, size: 130, color: "#cffafe" });
        break;
      case "airborne":
        add("shock", 0.45, { x: item.x, y: item.y, size: 80, color: "#a5f3fc" });
        break;
      case "blocked":
        add("spark", 0.3, { x: item.x, y: item.y + 30, size: 34, color: "#cffafe", seed: item.x });
        break;
      case "cast":
        if (item.skill === "hop") add("shock", 0.3, { x: item.x, y: item.y, size: 50, color: "#86efac" });
        break;
      case "dashline":
        add("trail", 0.45, { from: item.from, to: item.to, width: 60, color: "rgba(220, 38, 38, 0.85)" });
        break;
      case "hurt":
        shake = 0.45;
        text(item.x, item.y - 150, `-${item.amount}`, "#f87171", 34);
        if (item.stun) text(item.x, item.y - 190, t("Choáng!"), "#fde047", 30);
        break;
      case "lightning":
        add("lightning", 0.25, { from: item.from, to: item.to });
        break;
      case "impact":
        shake = 1;
        add("shock", 0.7, { x: item.x, y: item.y, size: ULT.radius, color: "#fb923c" });
        add("shock", 0.9, { x: item.x, y: item.y, size: ULT.radius * 1.3, color: "#fdba74" });
        add("spark", 0.7, { x: item.x, y: item.y, size: 220, color: "#f97316", seed: 1 });
        break;
      case "slash":
        shake = Math.max(shake, 0.4);
        add("slash", 0.35, {
          x: item.x + (Math.random() - 0.5) * 140,
          y: item.y - 60 + (Math.random() - 0.5) * 90,
          angle: item.index * 1.05 + Math.random() * 0.4,
          size: 210,
          color: item.index % 2 ? "#bbf7d0" : "#fef9c3",
          glow: item.index % 2 ? "#22c55e" : "#facc15",
        });
        break;
      default:
    }
  }

  return {
    resize,
    draw,
    event,
    toWorld,
    marker: (point) => add("marker", 0.55, point),
    destroy: stopWatching,
  };
}
