/**
 * Tuyệt chiêu. Mỗi chiêu là một "hành động" có đồng hồ riêng: `update(world, action, dt)` trả true khi xong.
 * Sát thương tính bằng "bước" (1 = một đáp án đúng). Trùm chỉ bị đẩy/khựng: muốn hạ phải nói đủ từ.
 */
import { tankHome } from "./weapons.js";

const alive = (world) => world.state.enemies.filter((enemy) => !enemy.dead);
const xOf = (world, enemy) => enemy.u * world.state.width;
const ease = (t) => t * t * (3 - 2 * t);
const mix = (from, to, t) => from + (to - from) * ease(Math.min(1, Math.max(0, t)));

/** Tâm vùng đông quái nhất (bằng nhau thì chọn chỗ gần tường hơn). */
export function densestPoint(world, radius) {
  let best = null;
  for (const enemy of alive(world)) {
    const x = xOf(world, enemy);
    const crowd = alive(world).filter((other) => Math.hypot(xOf(world, other) - x, other.y - enemy.y) <= radius).length;
    const score = crowd + enemy.y / 10000;
    if (!best || score > best.score) best = { x, y: Math.max(120, enemy.y), score };
  }
  return best;
}

function within(world, x, y, radius) {
  return alive(world).filter((enemy) => Math.hypot(xOf(world, enemy) - x, enemy.y - y) <= radius + enemy.size * 0.3);
}

const ULTIMATES = {
  /** Sao Chổi Pegasus: quả cầu bay dọc làn, đẩy văng kẻ địch. */
  comet: {
    start(world, action) {
      action.x = action.aim.x;
      action.y = world.tankY - 90;
      action.radius = 135;
      action.hit = new Set();
    },
    update(world, action, dt) {
      const tank = action.tank;
      const home = tankHome(world, tank.slot);
      if (action.time < 0.3) {
        tank.pose = { x: mix(home.x, action.x, action.time / 0.3), y: home.y, scale: 1 };
        return false;
      }
      if (!action.launched) {
        action.launched = true;
        world.sound("comet");
      }
      action.y -= 900 * dt;
      tank.pose = { x: mix(action.x, home.x, (action.time - 0.5) / 0.5), y: home.y, scale: 1 };
      for (const enemy of within(world, action.x, action.y, action.radius)) {
        if (action.hit.has(enemy.id)) continue;
        action.hit.add(enemy.id);
        world.damage(enemy, 1.5);
        enemy.push += enemy.type === "boss" ? 70 : 230;
      }
      return action.y < -action.radius && action.time > 1;
    },
  },

  /** Đạn Đạo Oanh Tạc: khóa một vùng tròn, mưa tên lửa và làm chậm. */
  bombard: {
    start(world, action) {
      action.radius = 215;
      action.ticks = 0;
      world.sound("lock");
    },
    update(world, action) {
      const LOCK = 0.6;
      const TICK = 0.25;
      if (action.time < LOCK) return false;
      while (action.ticks < 7 && action.time >= LOCK + action.ticks * TICK) {
        action.ticks += 1;
        const angle = world.random() * Math.PI * 2;
        const distance = Math.sqrt(world.random()) * action.radius * 0.8;
        world.fx("blast", action.aim.x + Math.cos(angle) * distance, action.aim.y + Math.sin(angle) * distance, { life: 0.45, radius: 85 });
        world.sound("missile");
        for (const enemy of within(world, action.aim.x, action.aim.y, action.radius)) {
          world.damage(enemy, 0.25);
          enemy.slow = 4;
        }
      }
      return action.ticks >= 7 && action.time >= LOCK + 7 * TICK;
    },
  },

  /** Thần Long Đại Hiệp: Panda nhảy vào giữa địch, trúc xoay quanh rồi lùi về. */
  dragon: {
    start(world, action) {
      action.radius = 190;
      action.nextTick = 1.2;
      world.sound("leap");
    },
    update(world, action) {
      const LAND = 0.7;
      const SPIN_END = 4.2;
      const BACK = 4.75;
      const tank = action.tank;
      const home = tankHome(world, tank.slot);
      const { x, y } = action.aim;
      if (action.time < LAND) {
        const t = action.time / LAND;
        tank.pose = { x: mix(home.x, x, t), y: mix(home.y, y, t) - Math.sin(Math.PI * t) * 160, scale: 1 + Math.sin(Math.PI * t) * 0.45 };
        return false;
      }
      if (!action.landed) {
        action.landed = true;
        world.fx("shockwave", x, y, { life: 0.6, radius: 240, color: "#4ade80" });
        world.sound("explosion");
        for (const enemy of within(world, x, y, 230)) world.damage(enemy, 1);
      }
      if (action.time < SPIN_END) {
        tank.pose = { x, y, scale: 1 };
        if (action.time >= action.nextTick) {
          action.nextTick += 0.5;
          world.sound("bamboo");
          for (const enemy of within(world, x, y, action.radius)) {
            world.damage(enemy, 0.2);
            enemy.slow = Math.max(enemy.slow, 1.2);
          }
        }
        return false;
      }
      const t = (action.time - SPIN_END) / (BACK - SPIN_END);
      tank.pose = { x: mix(x, home.x, t), y: mix(y, home.y, t) - Math.sin(Math.PI * Math.min(1, t)) * 110, scale: 1 };
      return action.time >= BACK;
    },
  },

  /** Đại Bác Lazer: tụ 0.3s rồi quét dọc cả màn hình. */
  beam: {
    start(world, action) {
      action.halfWidth = 80;
      action.hit = new Set();
      world.sound("charge");
    },
    update(world, action) {
      const AIM = 0.25;
      const CHARGE = AIM + 0.3;
      const END = CHARGE + 0.75;
      const tank = action.tank;
      const home = tankHome(world, tank.slot);
      tank.pose = { x: mix(home.x, action.aim.x, action.time / AIM), y: home.y, scale: 1 };
      if (action.time < CHARGE) return false;
      if (!action.fired) {
        action.fired = true;
        world.sound("beam");
      }
      for (const enemy of alive(world)) {
        if (action.hit.has(enemy.id) || Math.abs(xOf(world, enemy) - action.aim.x) > action.halfWidth + enemy.size * 0.3) continue;
        action.hit.add(enemy.id);
        world.damage(enemy, 2.5);
      }
      if (action.time < END) return false;
      return true;
    },
  },
};

/** Trả về false khi xe chưa đầy nộ, đang tung chiêu hoặc sân không có địch. */
export function castUltimate(world, tank) {
  const { state } = world;
  if (tank.rage < 100 || state.actions.some((action) => action.tank === tank)) return false;
  const kind = tank.def.ultimate;
  const aim = densestPoint(world, kind === "bombard" || kind === "dragon" ? 215 : 135);
  if (!aim) return false;
  tank.rage = 0;
  const action = { kind, tank, aim, time: 0 };
  ULTIMATES[kind].start(world, action);
  state.actions.push(action);
  return true;
}

export function updateUltimates(world, dt) {
  const { state } = world;
  state.actions = state.actions.filter((action) => {
    action.time += dt;
    if (!ULTIMATES[action.kind].update(world, action, dt)) return true;
    action.tank.pose = null;
    return false;
  });
}
