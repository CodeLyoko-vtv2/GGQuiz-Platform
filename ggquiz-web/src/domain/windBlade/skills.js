/** Chiêu của nhân vật: lốc xoáy, màn gió, lướt gió và chiêu cuối gọi Cự Thạch. */
import { DASH, ITEMS, LAYER, RAGE_MAX, TORNADO, ULT, WALL } from "./config.js";
import { angleTo, distance, inside, offset } from "./geometry.js";
import { damageByAbility, isBoss, killEnemy, launch } from "./combat.js";

export const cooldownScale = (state) => (state.items.boots ? ITEMS.boots.cooldown : 1);

export const nearestEnemy = (state) =>
  state.enemies.reduce((best, enemy) => (!best || distance(state.hero, enemy) < distance(state.hero, best) ? enemy : best), null);

export function releaseTornado(battle, target) {
  const { hero } = battle.state;
  const angle = angleTo(hero, target);
  battle.state.projectiles.push({
    id: battle.nextId(),
    kind: "tornado",
    x: hero.x,
    y: hero.y,
    vx: Math.cos(angle) * TORNADO.speed,
    vy: Math.sin(angle) * TORNADO.speed,
    radius: TORNADO.radius,
    life: TORNADO.life,
    hits: [],
    hostile: false,
  });
  battle.emit({ type: "tornado" });
}

export function hitByTornado(battle, tornado, enemy) {
  if (tornado.hits.includes(enemy.id)) return;
  tornado.hits.push(enemy.id);
  launch(enemy, TORNADO.airborne);
  damageByAbility(battle, enemy, TORNADO.damage);
  battle.emit({ type: "airborne", x: enemy.x, y: enemy.y });
}

export function canUlt(state) {
  if (state.ult || state.cooldowns.ult > 0 || !state.enemies.length) return false;
  return state.rage >= RAGE_MAX || state.enemies.some((enemy) => enemy.airborne > 0);
}

export function skillReady(state, id) {
  if (state.phase !== "playing" || state.ult) return false;
  if (id === "ult") return canUlt(state);
  if (state.cooldowns[id] > 0) return false;
  return id !== "dash" || state.hero.stun <= 0;
}

/** Chỗ đông địch nhất, để Cự Thạch húc vào; bằng nhau thì ưu tiên tướng. */
function crowdCenter(enemies) {
  const score = (center) => enemies.filter((enemy) => distance(center, enemy) <= ULT.radius).length + (isBoss(center) ? 0.5 : 0);
  const best = enemies.reduce((top, enemy) => (score(enemy) > score(top) ? enemy : top), enemies[0]);
  return { x: best.x, y: best.y };
}

const SKILLS = {
  /** `aim`: điểm con trỏ đang chỉ; không có thì chắn về phía địch gần nhất. */
  wall(battle, aim) {
    const { state } = battle;
    const { hero } = state;
    const toward = aim || nearestEnemy(state) || { x: hero.x + hero.face, y: hero.y };
    const angle = angleTo(hero, toward);
    const center = offset(hero, angle, WALL.offset);
    state.wall = {
      a: offset(center, angle - Math.PI / 2, WALL.length / 2),
      b: offset(center, angle + Math.PI / 2, WALL.length / 2),
      angle,
      t: WALL.duration,
    };
    state.cooldowns.wall = WALL.cooldown * cooldownScale(state);
  },

  /** Lướt theo phím đang giữ, rồi tới điểm đang chạy tới, rồi con trỏ; không có gì thì tránh địch gần nhất. */
  dash(battle, aim, heading) {
    const { state } = battle;
    const { hero } = state;
    let angle;
    if (heading?.dx || heading?.dy) angle = Math.atan2(heading.dy, heading.dx);
    else if (hero.target) angle = angleTo(hero, hero.target);
    else if (aim) angle = angleTo(hero, aim);
    else {
      const threat = nearestEnemy(state);
      angle = threat ? angleTo(threat, hero) : hero.face > 0 ? 0 : Math.PI;
    }
    hero.dash = { from: { x: hero.x, y: hero.y }, to: inside(offset(hero, angle, DASH.distance), state.world, 40), t: 0 };
    hero.target = null;
    state.cooldowns.dash = DASH.cooldown * cooldownScale(state);
    state.sinceDash = 0;
  },

  ult(battle) {
    const { state } = battle;
    const center = crowdCenter(state.enemies);
    // Cự Thạch lao vào từ cạnh sân xa hơn
    const fromLeft = center.x > state.world.width / 2;
    state.ult = {
      t: 0,
      center,
      from: { x: fromLeft ? -200 : state.world.width + 200, y: center.y - 60 },
      slashes: 0,
      targets: null,
    };
    state.rage = 0;
    state.cooldowns.ult = ULT.cooldown;
    state.hero.dash = null;
    state.hero.target = null;
    state.projectiles = state.projectiles.filter((projectile) => !projectile.hostile);
  },
};

export function castSkill(battle, id, aim, heading) {
  if (!skillReady(battle.state, id)) return false;
  SKILLS[id](battle, aim, heading);
  battle.emit({ type: "skill", id });
  return true;
}

/** Trong lúc tung chiêu cuối, cả sân đứng lại chờ. */
export function updateUlt(battle, delta) {
  const { state, emit } = battle;
  const { ult } = state;
  ult.t += delta;
  if (!ult.targets) {
    if (ult.t < ULT.charge) return;
    for (const enemy of state.enemies) if (distance(enemy, ult.center) <= ULT.radius) launch(enemy, ULT.airborne);
    ult.targets = state.enemies.filter((enemy) => enemy.airborne > 0).map((enemy) => enemy.id);
    Object.assign(state.hero, inside(ult.center, state.world, 40));
    emit({ type: "impact", x: ult.center.x, y: ult.center.y });
    return;
  }
  const due = Math.min(ULT.slashes, Math.floor((ult.t - ULT.charge) / ULT.gap));
  while (ult.slashes < due) {
    ult.slashes += 1;
    emit({ type: "slash", index: ult.slashes, x: ult.center.x, y: ult.center.y });
  }
  if (ult.t < ULT.charge + (ULT.slashes + 1.5) * ULT.gap) return;
  const targets = state.enemies.filter((enemy) => ult.targets.includes(enemy.id));
  state.ult = null;
  for (const enemy of targets) {
    enemy.airborne = Math.min(enemy.airborne, 0.4);
    if (isBoss(enemy)) damageByAbility(battle, enemy, ULT.bossLayers * LAYER);
    else killEnemy(battle, enemy, false);
  }
}
