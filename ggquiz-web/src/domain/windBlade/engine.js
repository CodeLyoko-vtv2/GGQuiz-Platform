/**
 * Mô phỏng một trận "Phong Thần Kiếm" (không đụng DOM, chạy được trong Node để cân bằng số liệu).
 * `judge(typed, word)` trả về null (không khớp) hoặc { exact, done, form }.
 */
import {
  BOSS_KINDS,
  DASH,
  DIFFICULTIES,
  HERO,
  ITEMS,
  LAYER,
  MAX_CARDS,
  MIN_WORDS,
  RAGE_MAX,
  RAGE_PER_WORD,
  TORNADO,
  WAVE_HEAL,
} from "./config.js";
import { distance, inside, segmentDistance, segmentsCross } from "./geometry.js";
import { damageByAbility, findEnemy, heal, hurtHero, isBoss, killEnemy } from "./combat.js";
import { updateEnemies } from "./enemies.js";
import { hitByTornado, nearestEnemy, releaseTornado, updateUlt, castSkill } from "./skills.js";

const EDGES = ["top", "right", "bottom", "left"];
const SPAWN_MARGIN = 55;
const HINT_COST = 30;

export function shuffle(items, random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/** Hàng chờ từ của trận: tối đa MAX_CARDS thẻ, bộ ít thẻ thì lặp lại cho đủ MIN_WORDS. */
export function buildQueue(words, random = Math.random) {
  const deck = shuffle(words, random).slice(0, MAX_CARDS);
  const queue = [...deck];
  while (deck.length && queue.length < MIN_WORDS) queue.push(...shuffle(deck, random).slice(0, MIN_WORDS - queue.length));
  return { deck, queue };
}

export function createBattle({ words, difficulty, judge, random = Math.random, world = { width: 1600, height: 900 } }) {
  const rules = DIFFICULTIES[difficulty] || DIFFICULTIES.diamond;
  const { deck, queue } = buildQueue(words, random);
  const total = queue.length;
  let events = [];
  let serial = 0;
  let typedBefore = "";
  // Số ký tự đã khớp với mục tiêu đang khóa
  let lockDepth = 0;

  const state = {
    phase: "playing", // playing | intermission | won | lost
    world: { ...world },
    hero: { x: world.width / 2, y: world.height / 2, hp: HERO.maxHp, maxHp: HERO.maxHp, face: 1, vx: 0, vy: 0, target: null, dash: null, stun: 0, flash: 0 },
    enemies: [],
    projectiles: [],
    wall: null,
    ult: null,
    lockId: null,
    wave: 0,
    pending: [],
    spawnTimer: 0,
    spawned: 0,
    stacks: 0,
    rage: 0,
    gold: 0,
    combo: 0,
    score: 0,
    sinceDash: 0,
    items: {},
    cooldowns: { wall: 0, dash: 0, ult: 0 },
    time: 0,
    stats: { solved: 0, kills: 0, bossKills: 0, maxCombo: 0, keys: 0, errors: 0, chars: 0 },
  };

  const review = new Map();
  const battle = {
    state,
    queue,
    rules,
    random,
    emit: (event) => events.push(event),
    nextId: () => (serial += 1),
  };

  const flag = (word, reason, typed = "") => {
    const before = review.get(word.id);
    // Gõ sai đáng xem lại hơn là xin gợi ý
    if (before?.reason === "typo" && reason !== "typo") return;
    review.set(word.id, { word, reason, typed: typed || before?.typed || "" });
  };

  /* ---------- Đợt quái ---------- */

  /** Từ tiếp theo; hàng chờ cạn (tướng còn máu) thì ôn lại một thẻ không có trên sân. */
  function drawWord() {
    if (queue.length) return queue.shift();
    const shown = new Set(state.enemies.map((enemy) => enemy.word.id));
    const spare = deck.filter((word) => !shown.has(word.id));
    const pool = spare.length ? spare : deck;
    return pool[Math.floor(random() * pool.length)];
  }

  function bossesOf(wave) {
    if (wave < 2 || wave % rules.bossEvery !== 0) return [];
    // Nhịp dày (Thách Đấu): cứ ba đợt thì cả hai tướng cùng ra
    if (rules.bossEvery === 1 && wave % 3 === 0) return [...BOSS_KINDS];
    const turn = Math.floor(wave / rules.bossEvery) - 1;
    return [BOSS_KINDS[turn % BOSS_KINDS.length]];
  }

  function startWave() {
    state.wave += 1;
    const bosses = bossesOf(state.wave);
    const reserved = bosses.length * rules.bossLayers;
    const count = Math.max(0, Math.min(rules.waveSize, queue.length - reserved));
    const plan = Array.from({ length: count }, (_, i) => (i % 3 === 2 ? "caster" : "melee"));
    plan.splice(Math.min(2, plan.length), 0, ...bosses);
    state.pending = plan.length ? plan : ["melee"];
    state.spawnTimer = 0.8;
    state.phase = "playing";
    battle.emit({ type: "wave", wave: state.wave, bosses });
  }

  function spawnPoint(edge) {
    const { width, height } = state.world;
    const along = 0.12 + random() * 0.76;
    if (edge === "top") return { x: width * along, y: SPAWN_MARGIN + 40 };
    if (edge === "bottom") return { x: width * along, y: height - SPAWN_MARGIN };
    return { x: edge === "left" ? SPAWN_MARGIN : width - SPAWN_MARGIN, y: height * along };
  }

  function spawn(kind) {
    // Lần lượt đủ bốn cạnh; cạnh sát nhân vật thì đổi sang cạnh đối diện
    const index = state.spawned % EDGES.length;
    let point = spawnPoint(EDGES[index]);
    if (distance(point, state.hero) < 260) point = spawnPoint(EDGES[(index + 2) % EDGES.length]);
    state.spawned += 1;
    const layers = BOSS_KINDS.includes(kind) ? rules.bossLayers : 1;
    state.enemies.push({
      id: battle.nextId(),
      kind,
      ...point,
      hp: layers * LAYER,
      maxHp: layers * LAYER,
      word: drawWord(),
      hints: 0,
      airborne: 0,
      doomed: false,
      cooldown: 0.8 + random(),
      action: null,
      turn: 0,
      face: point.x < state.hero.x ? 1 : -1,
      flash: 0,
      age: 0,
    });
    battle.emit({ type: "spawn", kind, x: point.x, y: point.y });
  }

  function updateSpawns(delta) {
    state.spawnTimer -= delta;
    if (!state.pending.length || state.enemies.length >= rules.maxAlive) return;
    // Sân trống thì không để người chơi ngồi chờ
    if (state.spawnTimer > 0 && state.enemies.length) return;
    spawn(state.pending.shift());
    state.spawnTimer = rules.spawnGap;
  }

  function checkWave() {
    if (state.phase !== "playing" || state.ult || state.pending.length || state.enemies.length) return;
    state.projectiles = [];
    state.wall = null;
    if (!queue.length) {
      state.phase = "won";
      battle.emit({ type: "win" });
      return;
    }
    state.phase = "intermission";
    battle.emit({ type: "wave-clear", wave: state.wave });
  }

  /* ---------- Gõ từ ---------- */

  const matchesOf = (typed) =>
    state.enemies
      .map((enemy) => ({ enemy, match: judge(typed, enemy.word) }))
      .filter((item) => item.match)
      .sort((a, b) => distance(state.hero, a.enemy) - distance(state.hero, b.enemy));

  function setLock(enemy) {
    if (state.lockId === enemy.id) return;
    state.lockId = enemy.id;
    battle.emit({ type: "lock", id: enemy.id, word: enemy.word });
  }

  function chainLightning(from, struckId) {
    const { targets, damage, reach } = ITEMS.chain;
    const victims = state.enemies
      .filter((enemy) => enemy.id !== struckId && distance(enemy, from) <= reach)
      .sort((a, b) => distance(a, from) - distance(b, from))
      .slice(0, targets);
    let previous = from;
    for (const enemy of victims) {
      const to = { x: enemy.x, y: enemy.y };
      battle.emit({ type: "lightning", from: previous, to });
      previous = to;
      damageByAbility(battle, enemy, damage);
    }
  }

  function fire(enemy, match) {
    const target = { x: enemy.x, y: enemy.y };
    state.stats.solved += 1;
    state.stats.chars += match.form.length;
    state.combo += 1;
    state.stats.maxCombo = Math.max(state.stats.maxCombo, state.combo);
    state.score += (100 + match.form.length * 5) * Math.min(5, 1 + Math.floor(state.combo / 5));
    state.hero.face = target.x >= state.hero.x ? 1 : -1;
    state.lockId = null;
    typedBefore = "";

    enemy.hp -= LAYER;
    enemy.flash = 0.25;
    battle.emit({ type: "strike", x: target.x, y: target.y, id: enemy.id });
    if (enemy.hp <= 0) {
      if (isBoss(enemy)) state.score += 500;
      killEnemy(battle, enemy, true);
    } else {
      enemy.word = drawWord();
      enemy.hints = 0;
    }

    state.stacks += 1;
    if (state.stacks >= TORNADO.every) {
      state.stacks = 0;
      releaseTornado(battle, target);
    }
    state.rage = Math.min(RAGE_MAX, state.rage + RAGE_PER_WORD);
    state.sinceDash += 1;
    if (state.sinceDash >= DASH.refundEvery) {
      state.sinceDash = 0;
      state.cooldowns.dash = 0;
    }
    if (state.items.chain) chainLightning(target, enemy.id);
    checkWave();
  }

  function mistake(typed, errors) {
    state.stats.errors += errors;
    const locked = findEnemy(battle, state.lockId);
    // Mới trùng một phím đầu thì chưa chắc người chơi đang gõ từ này
    if (locked && lockDepth >= 2) flag(locked.word, "typo", typed);
    battle.emit({ type: "mistake" });
  }

  /**
   * Chữ đang gõ thay đổi. `composing`: bộ gõ còn đang ghép chữ nên chưa tính là sai.
   * Trả về "empty" | "partial" | "wrong" | "fired".
   */
  function type(typed, { composing = false } = {}) {
    if (state.phase !== "playing") return "empty";
    const added = Math.max(0, typed.length - typedBefore.length);
    state.stats.keys += added;
    typedBefore = typed;
    if (!typed.trim()) {
      state.lockId = null;
      return "empty";
    }
    const matches = matchesOf(typed);
    if (!matches.length) {
      if (composing) return "partial";
      if (added) mistake(typed, added);
      return "wrong";
    }
    const lock = matches.find((item) => item.enemy.id === state.lockId) || matches[0];
    setLock(lock.enemy);
    lockDepth = typed.trim().length;
    const hit = lock.match.exact ? lock : matches.find((item) => item.match.exact);
    // Còn đáp án dài hơn bắt đầu bằng chữ này thì chờ gõ tiếp (hoặc Enter)
    if (!hit || matches.some((item) => !item.match.exact)) return "partial";
    fire(hit.enemy, hit.match);
    return "fired";
  }

  /** Enter: bắn ngay đáp án đã gõ đủ, chưa đủ thì tính là sai. */
  function confirm(typed) {
    if (state.phase !== "playing" || !typed.trim()) return "empty";
    const matches = matchesOf(typed).filter((item) => item.match.exact);
    const hit = matches.find((item) => item.enemy.id === state.lockId) || matches[0];
    if (hit) {
      fire(hit.enemy, hit.match);
      return "fired";
    }
    state.combo = 0;
    mistake(typed, 1);
    return "wrong";
  }

  function hint() {
    if (state.phase !== "playing") return false;
    const enemy = findEnemy(battle, state.lockId) || nearestEnemy(state);
    if (!enemy) return false;
    setLock(enemy);
    enemy.hints += 1;
    state.score = Math.max(0, state.score - HINT_COST);
    flag(enemy.word, "hint");
    battle.emit({ type: "hint" });
    return true;
  }

  /* ---------- Cửa hàng ---------- */

  function buy(id) {
    const item = ITEMS[id];
    if (!item || state.items[id] || state.gold < item.price) return false;
    if (state.phase !== "playing" && state.phase !== "intermission") return false;
    state.gold -= item.price;
    state.items[id] = true;
    battle.emit({ type: "buy", id });
    return true;
  }

  function nextWave() {
    if (state.phase !== "intermission") return;
    heal(battle, WAVE_HEAL);
    typedBefore = "";
    startWave();
  }

  /* ---------- Chuyển động ---------- */

  function updateHero(delta, heading) {
    const { hero, world } = state;
    hero.flash = Math.max(0, hero.flash - delta);
    if (hero.dash) {
      hero.dash.t += delta;
      const ratio = Math.min(1, hero.dash.t / DASH.duration);
      hero.x = hero.dash.from.x + (hero.dash.to.x - hero.dash.from.x) * ratio;
      hero.y = hero.dash.from.y + (hero.dash.to.y - hero.dash.from.y) * ratio;
      if (ratio === 1) hero.dash = null;
      return;
    }
    if (hero.stun > 0) {
      hero.stun -= delta;
      return;
    }
    const speed = HERO.speed * (state.items.boots ? ITEMS.boots.speed : 1) * delta;
    let dx = heading?.dx || 0;
    let dy = heading?.dy || 0;
    let step = speed;
    if (dx || dy) hero.target = null;
    else if (hero.target) {
      dx = hero.target.x - hero.x;
      dy = hero.target.y - hero.y;
      step = Math.min(speed, Math.hypot(dx, dy));
      if (step < speed) hero.target = null;
    }
    const length = Math.hypot(dx, dy);
    if (!length) return;
    Object.assign(hero, inside({ x: hero.x + (dx / length) * step, y: hero.y + (dy / length) * step }, world, 40));
    if (Math.abs(dx / length) > 0.3) hero.face = dx > 0 ? 1 : -1;
  }

  /** Vận tốc thật của nhân vật, để địch bắn đón đầu. */
  function moveHero(delta, heading) {
    const { x, y } = state.hero;
    updateHero(delta, heading);
    state.hero.vx = delta ? (state.hero.x - x) / delta : 0;
    state.hero.vy = delta ? (state.hero.y - y) / delta : 0;
  }

  function updateProjectiles(delta) {
    const { wall, hero, world } = state;
    const onField = (point, margin) =>
      point.x > -margin && point.x < world.width + margin && point.y > -margin && point.y < world.height + margin;
    state.projectiles = state.projectiles.filter((projectile) => {
      if (state.phase !== "playing") return false;
      const from = { x: projectile.x, y: projectile.y };
      projectile.x += projectile.vx * delta;
      projectile.y += projectile.vy * delta;
      if (projectile.kind === "tornado") {
        projectile.life -= delta;
        for (const enemy of [...state.enemies]) {
          if (segmentDistance(enemy, from, projectile) <= projectile.radius) hitByTornado(battle, projectile, enemy);
        }
        return projectile.life > 0 && onField(projectile, 100);
      }
      const walled =
        wall && (segmentsCross(from, projectile, wall.a, wall.b) || segmentDistance(projectile, wall.a, wall.b) < projectile.radius * 0.7);
      if (walled) {
        battle.emit({ type: "blocked", x: projectile.x, y: projectile.y });
        return false;
      }
      if (!hero.dash && segmentDistance(hero, from, projectile) <= projectile.radius + HERO.radius) {
        hurtHero(battle, projectile.damage);
        return false;
      }
      return onField(projectile, 80);
    });
  }

  function updateAirborne(delta) {
    for (const enemy of [...state.enemies]) {
      if (enemy.airborne <= 0) continue;
      enemy.airborne = Math.max(0, enemy.airborne - delta);
      if (!enemy.airborne && enemy.doomed) killEnemy(battle, enemy, false);
    }
  }

  /** `heading`: hướng phím mũi tên đang giữ { dx, dy }. */
  function update(delta, heading) {
    if (state.phase !== "playing") return;
    state.time += delta;
    for (const id of Object.keys(state.cooldowns)) state.cooldowns[id] = Math.max(0, state.cooldowns[id] - delta);
    if (state.ult) {
      updateUlt(battle, delta);
      checkWave();
      return;
    }
    if (state.wall) {
      state.wall.t -= delta;
      if (state.wall.t <= 0) state.wall = null;
    }
    moveHero(delta, heading);
    updateSpawns(delta);
    updateAirborne(delta);
    updateEnemies(battle, delta);
    updateProjectiles(delta);
    checkWave();
  }

  function result() {
    const { stats } = state;
    if (state.phase === "lost") for (const enemy of state.enemies) if (!review.has(enemy.word.id)) flag(enemy.word, "left");
    const minutes = state.time / 60;
    return {
      won: state.phase === "won",
      score: state.score,
      wpm: minutes ? Math.round(stats.chars / 5 / minutes) : 0,
      accuracy: stats.keys ? Math.max(0, Math.round(((stats.keys - stats.errors) / stats.keys) * 100)) : null,
      solved: stats.solved,
      total,
      wave: state.wave,
      kills: stats.kills,
      bossKills: stats.bossKills,
      maxCombo: stats.maxCombo,
      timeMs: Math.round(state.time * 1000),
      review: [...review.values()],
    };
  }

  function moveTo(point) {
    if (state.phase !== "playing" || state.ult) return;
    state.hero.target = inside(point, state.world, 40);
  }

  function resize(next) {
    state.world = { ...next };
    // Chưa vào trận thì nhân vật đứng giữa sân mới
    if (!state.time) Object.assign(state.hero, { x: next.width / 2, y: next.height / 2 });
    Object.assign(state.hero, inside(state.hero, next, 40));
    state.hero.target = null;
    for (const enemy of state.enemies) Object.assign(enemy, inside(enemy, next, 40));
  }

  startWave();

  return {
    state,
    update,
    type,
    confirm,
    hint,
    buy,
    nextWave,
    moveTo,
    resize,
    result,
    cast: (id, aim, heading) => castSkill(battle, id, aim, heading),
    drainEvents() {
      const drained = events;
      events = [];
      return drained;
    },
  };
}
