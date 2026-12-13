/**
 * Hành vi của lính và tướng địch. Chiêu đang tung nằm trong `enemy.action` (cả vùng cảnh báo),
 * nên địch bị hạ hay hất tung là chiêu tự hủy.
 */
import { BLADE, MINIONS, SHADE } from "./config.js";
import { angleTo, distance, inCone, inside, offset, rayToEdge, segmentDistance } from "./geometry.js";
import { hurtHero } from "./combat.js";

const EDGE = 40;
const SPACING = 110;

function approach(battle, enemy, target, speed, delta) {
  const step = speed * battle.rules.speed * delta;
  Object.assign(enemy, inside(offset(enemy, angleTo(enemy, target), step), battle.state.world, EDGE));
}

function shoot(battle, enemy, angle, { kind, speed, radius, damage }) {
  battle.state.projectiles.push({
    id: battle.nextId(),
    kind,
    x: enemy.x,
    y: enemy.y,
    vx: Math.cos(angle) * speed * battle.rules.speed,
    vy: Math.sin(angle) * speed * battle.rules.speed,
    radius,
    damage,
    hostile: true,
  });
}

/** Góc bắn đón đầu: độ khó càng cao thì đoán hướng chạy càng sát. */
function aimAt(battle, from, speed) {
  const { hero } = battle.state;
  const flight = (distance(from, hero) / (speed * battle.rules.speed)) * battle.rules.lead;
  return angleTo(from, { x: hero.x + hero.vx * flight, y: hero.y + hero.vy * flight });
}

function cast(battle, enemy, type, windup, extra) {
  enemy.action = { type, t: 0, duration: windup * battle.rules.windup, ...extra };
  battle.emit({ type: "cast", skill: type, x: enemy.x, y: enemy.y });
}

/* ---------- Lính ---------- */

function melee(battle, enemy, delta) {
  const spec = MINIONS.melee;
  const { hero } = battle.state;
  if (enemy.action) {
    if (enemy.action.t < enemy.action.duration) return;
    enemy.action = null;
    enemy.cooldown = spec.cooldown;
    if (distance(enemy, hero) <= spec.reach + 18) hurtHero(battle, spec.damage);
    return;
  }
  if (distance(enemy, hero) > spec.reach) approach(battle, enemy, hero, spec.speed, delta);
  else if (enemy.cooldown <= 0) cast(battle, enemy, "swing", spec.windup);
}

function caster(battle, enemy, delta) {
  const spec = MINIONS.caster;
  const { hero } = battle.state;
  if (enemy.action) {
    if (enemy.action.t < enemy.action.duration) return;
    enemy.action = null;
    enemy.cooldown = spec.cooldown;
    shoot(battle, enemy, aimAt(battle, enemy, spec.orbSpeed), { kind: "orb", speed: spec.orbSpeed, radius: spec.orbRadius, damage: spec.damage });
    return;
  }
  if (distance(enemy, hero) > spec.range) approach(battle, enemy, hero, spec.speed, delta);
  else if (enemy.cooldown <= 0) cast(battle, enemy, "orb", spec.windup);
}

/* ---------- Kẻ Lưu Đầy ---------- */

function startHop(battle, enemy, hop) {
  const spec = BLADE.triple;
  const { hero, world } = battle.state;
  // Dừng ngay trước mặt để hai hình không đè lên nhau
  const reach = Math.min(spec.distance, Math.max(0, distance(enemy, hero) - 80));
  enemy.action = {
    type: "triple",
    hop,
    t: 0,
    duration: spec.hop + spec.pause,
    from: { x: enemy.x, y: enemy.y },
    to: inside(offset(enemy, angleTo(enemy, hero), reach), world, EDGE),
    touched: false,
  };
  battle.emit({ type: "cast", skill: "hop", x: enemy.x, y: enemy.y });
}

function runHop(battle, enemy) {
  const spec = BLADE.triple;
  const { action } = enemy;
  const ratio = Math.min(1, action.t / spec.hop);
  enemy.x = action.from.x + (action.to.x - action.from.x) * ratio;
  enemy.y = action.from.y + (action.to.y - action.from.y) * ratio;
  if (!action.touched && ratio < 1 && distance(enemy, battle.state.hero) < 90) {
    action.touched = true;
    hurtHero(battle, spec.contact);
  }
  if (action.t < action.duration) return;
  if (action.hop < spec.hops) startHop(battle, enemy, action.hop + 1);
  else cast(battle, enemy, "slam", spec.windup, { radius: spec.radius });
}

const BLADE_SKILLS = {
  triple: (battle, enemy) => startHop(battle, enemy, 1),
  burst: (battle, enemy) => cast(battle, enemy, "burst", BLADE.burst.windup, { radius: BLADE.burst.radius }),
  waves: (battle, enemy) => {
    const aim = aimAt(battle, enemy, BLADE.waves.speed);
    const angles = [aim - BLADE.waves.spread, aim, aim + BLADE.waves.spread];
    cast(battle, enemy, "waves", BLADE.waves.windup, { angles, length: BLADE.waves.length, width: BLADE.waves.radius * 2 });
  },
};

const BLADE_STRIKES = {
  slam: (battle, enemy, action) => {
    if (distance(enemy, battle.state.hero) <= action.radius) hurtHero(battle, BLADE.triple.damage);
  },
  burst: (battle, enemy, action) => {
    const { damage, stun } = BLADE.burst;
    if (distance(enemy, battle.state.hero) <= action.radius) hurtHero(battle, damage, { stun });
  },
  waves: (battle, enemy, action) => {
    for (const angle of action.angles) shoot(battle, enemy, angle, { kind: "wave", ...BLADE.waves });
  },
};

/* ---------- Kẻ Về Từ Cõi Chết ---------- */

const SHADE_SKILLS = {
  cross: (battle, enemy) => cast(battle, enemy, "cross", SHADE.cross.windup),
  sweep: (battle, enemy) =>
    cast(battle, enemy, "sweep", SHADE.sweep.windup, {
      angle: angleTo(enemy, battle.state.hero),
      half: SHADE.sweep.half,
      radius: SHADE.sweep.radius,
    }),
  line: (battle, enemy) => {
    const { hero, world } = battle.state;
    cast(battle, enemy, "line", SHADE.line.windup, {
      to: rayToEdge(enemy, angleTo(enemy, hero), world),
      width: SHADE.line.width,
    });
  },
};

const SHADE_STRIKES = {
  cross: (battle, enemy) => shoot(battle, enemy, aimAt(battle, enemy, SHADE.cross.speed), { kind: "cross", ...SHADE.cross }),
  sweep: (battle, enemy, action) => {
    if (inCone(battle.state.hero, enemy, action.angle, action.half, action.radius)) hurtHero(battle, SHADE.sweep.damage);
  },
  line: (battle, enemy, action) => {
    const from = { x: enemy.x, y: enemy.y };
    if (segmentDistance(battle.state.hero, from, action.to) <= action.width / 2) hurtHero(battle, SHADE.line.damage);
    battle.emit({ type: "dashline", from, to: action.to });
    Object.assign(enemy, inside(action.to, battle.state.world, EDGE));
  },
};

/* ---------- Tướng ---------- */

const BOSSES = {
  blade: { spec: BLADE, skills: BLADE_SKILLS, strikes: BLADE_STRIKES },
  shade: { spec: SHADE, skills: SHADE_SKILLS, strikes: SHADE_STRIKES },
};

function boss(battle, enemy, delta) {
  const { spec, skills, strikes } = BOSSES[enemy.kind];
  const { action } = enemy;
  if (action?.type === "triple") {
    runHop(battle, enemy);
    return;
  }
  if (action) {
    if (action.t < action.duration) return;
    enemy.action = null;
    enemy.cooldown = spec.rest * battle.rules.windup;
    strikes[action.type](battle, enemy, action);
    return;
  }
  const { hero } = battle.state;
  const gap = distance(enemy, hero);
  if (gap > spec.keep) approach(battle, enemy, hero, spec.speed, delta);
  if (enemy.cooldown > 0 || gap > spec.keep * 1.8) return;
  const skill = spec.rotation[enemy.turn % spec.rotation.length];
  enemy.turn += 1;
  skills[skill](battle, enemy);
}

const BEHAVIOURS = { melee, caster, blade: boss, shade: boss };

/** Địch giãn nhau ra để khung chữ không chồng lên nhau. */
function separate(battle) {
  const { enemies, world } = battle.state;
  for (let i = 0; i < enemies.length; i += 1) {
    for (let j = i + 1; j < enemies.length; j += 1) {
      const a = enemies[i];
      const b = enemies[j];
      const gap = distance(a, b);
      if (gap >= SPACING || a.airborne || b.airborne) continue;
      const angle = gap ? angleTo(a, b) : battle.random() * Math.PI * 2;
      const push = (SPACING - gap) * 0.04;
      Object.assign(a, inside(offset(a, angle, -push), world, EDGE));
      Object.assign(b, inside(offset(b, angle, push), world, EDGE));
    }
  }
}

export function updateEnemies(battle, delta) {
  for (const enemy of [...battle.state.enemies]) {
    if (battle.state.phase !== "playing") return;
    enemy.flash = Math.max(0, enemy.flash - delta);
    enemy.age += delta;
    // Vừa xuất hiện thì đứng một nhịp; đang bay trên không thì không làm gì được
    if (enemy.airborne > 0 || enemy.age < 0.6) continue;
    enemy.cooldown -= delta;
    if (enemy.action) enemy.action.t += delta;
    enemy.face = battle.state.hero.x >= enemy.x ? 1 : -1;
    BEHAVIOURS[enemy.kind](battle, enemy, delta);
  }
  separate(battle);
}
