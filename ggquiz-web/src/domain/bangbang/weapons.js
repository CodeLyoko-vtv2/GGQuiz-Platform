/** Đòn đánh thường: loạt đạn của cả đội hình khi người chơi trả lời đúng. */

const SPLASH_RADIUS = 130;
const HIT_DISTANCE = 26;
const SHOT_GAP = 0.07;

/** Vị trí đứng và cỡ vẽ của chiến xa ở ô `slot`. */
export function tankHome(world, slot) {
  const lane = world.state.width / world.state.tanks.length;
  return { x: lane * (slot + 0.5), y: world.tankY, size: Math.min(155, lane * 0.92) };
}

/**
 * `damage`: số "bước" của loạt đạn (1 đáp án đúng = 1), chia đều cho các xe rồi cho từng viên.
 * Phần `core` trừ được mọi quái; phần thưởng thêm (bạo kích, nổ lan) không tác dụng lên trùm.
 */
export function fireVolley(world, enemy, damage, repeats) {
  const { state } = world;
  const share = damage / state.tanks.length;
  state.tanks.forEach((tank) => {
    const { shots, bullet, speed } = tank.def;
    const count = shots * repeats;
    const home = tankHome(world, tank.slot);
    tank.recoil = 0.18;
    for (let i = 0; i < count; i += 1) {
      tank.shotCount += 1;
      // Cứ viên thứ 3 của Panda là một cái bánh bao khổng lồ
      const bun = bullet === "bamboo" && tank.shotCount % 3 === 0;
      const spread = shots > 1 ? ((i % shots) - (shots - 1) / 2) * 22 : 0;
      state.projectiles.push({
        kind: bun ? "bun" : bullet,
        color: tank.def.color,
        targetId: enemy.id,
        x: (tank.pose?.x ?? home.x) + spread,
        y: (tank.pose?.y ?? home.y) - home.size * 0.45,
        tx: enemy.u * state.width,
        ty: enemy.y,
        angle: -Math.PI / 2,
        speed: bun ? speed * 0.8 : speed,
        delay: (bullet === "slug" ? i : Math.floor(i / shots)) * SHOT_GAP,
        core: share / count,
        bonus: bun ? share / count : 0,
      });
    }
    world.sound(`shoot-${bullet}`);
  });
  enemy.incoming += damage;
}

function impact(world, shot, target) {
  const { state } = world;
  if (shot.kind === "bun") {
    world.fx("crumbs", shot.x, shot.y, { life: 0.7, radius: SPLASH_RADIUS });
    world.sound("bun");
    for (const other of state.enemies) {
      if (other !== target && !other.dead && Math.hypot(other.u * state.width - shot.x, other.y - shot.y) < SPLASH_RADIUS) {
        world.damage(other, shot.bonus / 2, { bonusOnly: true });
      }
    }
  } else {
    world.fx("spark", shot.x, shot.y, { life: 0.25, color: shot.color });
    if (shot.kind === "bamboo") world.sound("bamboo");
  }
  if (target && !target.dead) {
    target.incoming = Math.max(0, target.incoming - shot.core);
    world.damage(target, shot.core, { word: true });
    if (shot.bonus) world.damage(target, shot.bonus, { bonusOnly: true });
  }
}

/** Đạn tự bám mục tiêu; mục tiêu đã nổ thì bay nốt tới chỗ cũ. */
export function updateProjectiles(world, dt) {
  const { state } = world;
  state.projectiles = state.projectiles.filter((shot) => {
    if (shot.delay > 0) {
      shot.delay -= dt;
      return true;
    }
    const target = state.enemies.find((enemy) => enemy.id === shot.targetId && !enemy.dead);
    if (target) {
      shot.tx = target.u * state.width;
      shot.ty = target.y;
    }
    const dx = shot.tx - shot.x;
    const dy = shot.ty - shot.y;
    const distance = Math.hypot(dx, dy);
    const step = shot.speed * dt;
    shot.angle = Math.atan2(dy, dx);
    if (distance > Math.max(HIT_DISTANCE, step)) {
      shot.x += (dx / distance) * step;
      shot.y += (dy / distance) * step;
      return true;
    }
    shot.x = shot.tx;
    shot.y = shot.ty;
    impact(world, shot, target);
    return false;
  });
}
