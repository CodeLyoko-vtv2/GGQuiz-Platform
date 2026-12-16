/**
 * Mô phỏng một trận phòng thủ. Không đụng DOM: giao diện gọi `update(dt)` mỗi khung hình,
 * đọc `state` để vẽ và lấy `drainEvents()` để phát tiếng, hiện thông báo.
 */
import * as config from "./config.js";
import { castUltimate as startUltimate, updateUltimates } from "./ultimates.js";
import { fireVolley, updateProjectiles } from "./weapons.js";
import { createDeck, isBossWave, planWave } from "./waves.js";

const EPSILON = 0.001;
const MAX_MULTIPLIER = 8;
const ANSWER_SCORE = 50;
const FIRST_INTRO = 3.2;
const INTRO = 2.4;

export function createBattle({ entries, squad, difficulty: level, sequence = false, width = config.WORLD.maxWidth, random = Math.random }) {
  const difficulty = config.DIFFICULTIES[level] || config.DIFFICULTIES.commander;
  const deck = createDeck(entries, random);
  const state = {
    width,
    time: 0,
    wave: 1,
    waves: difficulty.waves,
    phase: "intro",
    phaseTime: FIRST_INTRO,
    queue: [],
    spawnTimer: 0,
    wallHp: 100,
    shield: 0,
    freeze: 0,
    boost: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    wrong: 0,
    focusId: null,
    enemies: [],
    tanks: squad.map((id, slot) => ({ def: config.findTank(id), id, slot, rage: 0, shotCount: 0, recoil: 0, pose: null })),
    projectiles: [],
    actions: [],
    effects: [],
    items: { repair: 1, rage: 0, emp: 1, firepower: 0 },
  };
  const review = new Map();
  let events = [];
  let nextId = 1;

  const emit = (event) => events.push(event);
  const world = {
    state,
    random,
    tankY: config.WORLD.tankY,
    sound: (name) => emit({ type: "sound", name }),
    fx: (kind, x, y, extra) => state.effects.push({ kind, x, y, age: 0, seed: random() * 1000, ...extra }),
    damage: damageEnemy,
  };

  const isOver = () => state.phase === "won" || state.phase === "lost";
  const xOf = (enemy) => enemy.u * state.width;

  /* ---------- Kẻ địch ---------- */

  const entryOf = (enemy) => enemy.words[Math.min(enemy.wordIndex, enemy.words.length - 1)];
  const answersOf = (enemy) => {
    const entry = entryOf(enemy);
    return sequence ? [entry.answers[enemy.stage]] : entry.answers;
  };
  const stagesOf = (entry) => (sequence ? entry.answers.length : 1);
  const isTargetable = (enemy) => !enemy.dead && enemy.wordIndex < enemy.words.length && enemy.hp - enemy.incoming > EPSILON;
  const note = (enemy) => {
    const { card } = entryOf(enemy);
    review.set(card.id, card);
  };

  const busyCards = () => new Set(state.enemies.flatMap((enemy) => enemy.words.map((entry) => entry.id)));

  function freeLane(size) {
    const lanes = Math.max(2, Math.floor(state.width / 290));
    const top = (lane) =>
      state.enemies.reduce((min, enemy) => (Math.floor(enemy.u * lanes) === lane ? Math.min(min, enemy.y) : min), 2000);
    const clearances = Array.from({ length: lanes }, (_, lane) => top(lane));
    const best = Math.max(...clearances);
    const open = clearances.flatMap((value, lane) => (value >= Math.min(best, size * 2) ? [lane] : []));
    return (open[Math.floor(random() * open.length)] + 0.5) / lanes;
  }

  function spawn(type) {
    const def = config.ENEMIES[type];
    const boss = type === "boss";
    const busy = busyCards();
    const words = [];
    for (let i = 0; i < (boss ? difficulty.bossCores : def.steps); i += 1) {
      const entry = deck.draw(busy);
      busy.add(entry.id);
      words.push(entry);
    }
    const steps = words.reduce((sum, entry) => sum + stagesOf(entry), 0);
    const size = boss ? Math.min(def.size, state.width * 0.46) : def.size;
    state.enemies.push({
      id: nextId,
      type,
      def,
      size,
      words,
      wordIndex: 0,
      stage: 0,
      hp: steps,
      maxHp: steps,
      incoming: 0,
      u: boss ? 0.5 : freeLane(size),
      y: boss ? -size / 2 : config.WORLD.spawnY,
      speed: difficulty.speed * def.speed,
      slow: 0,
      push: 0,
      flash: 0,
      attack: config.BOSS_ATTACK_EVERY,
      dead: false,
    });
    nextId += 1;
    if (boss) {
      emit({ type: "boss" });
      world.sound("alarm");
    }
  }

  function grantItem(x, y) {
    const open = config.ITEM_IDS.filter((id) => state.items[id] < config.MAX_ITEMS);
    if (!open.length) return;
    const item = open[Math.floor(random() * open.length)];
    state.items[item] += 1;
    world.fx("pickup", x, y, { life: 1.1, item });
    world.sound("pickup");
  }

  function kill(enemy) {
    enemy.dead = true;
    state.score += enemy.def.score;
    const boss = enemy.type === "boss";
    world.fx("explosion", xOf(enemy), enemy.y, { life: boss ? 1.4 : 0.6, radius: enemy.size * (boss ? 1.3 : 0.8) });
    world.sound(boss ? "bossdown" : "explosion");
    if (boss || random() < config.ITEM_DROP_CHANCE) grantItem(xOf(enemy), enemy.y);
  }

  /** `word`: sát thương từ đáp án; trùm chỉ nhận loại này. `bonusOnly`: bạo kích, nổ lan. */
  function damageEnemy(enemy, amount, { word = false } = {}) {
    if (enemy.dead || !amount) return;
    enemy.flash = 0.16;
    if (enemy.type === "boss" && !word) return;
    enemy.hp -= amount;
    if (enemy.type === "boss") {
      world.fx("shockwave", xOf(enemy), enemy.y, { life: 0.4, radius: enemy.size * 0.6, color: "#f472b6" });
    }
    if (enemy.hp <= EPSILON) kill(enemy);
  }

  function breach(damage, x) {
    if (state.shield > 0) {
      world.fx("shockwave", x, config.WORLD.wallY, { life: 0.45, radius: 130, color: "#22d3ee" });
      world.sound("reflect");
      return false;
    }
    state.wallHp = Math.max(0, state.wallHp - damage);
    state.combo = 0;
    // Địch chạm được tường là một lần trượt: độ chính xác cuối trận tính từ đây
    state.wrong += 1;
    world.fx("explosion", x, config.WORLD.wallY, { life: 0.6, radius: 110 });
    world.sound("breach");
    emit({ type: "shake" });
    return true;
  }

  function moveEnemy(enemy, dt) {
    enemy.flash = Math.max(0, enemy.flash - dt);
    enemy.slow = Math.max(0, enemy.slow - dt);
    if (enemy.push > 0) {
      const step = Math.min(enemy.push, 700 * dt);
      enemy.push -= step;
      enemy.y = Math.max(config.WORLD.spawnY, enemy.y - step);
    }
    if (state.freeze > 0 || enemy.hp - enemy.incoming <= EPSILON) return;
    const speed = enemy.speed * (enemy.slow > 0 ? 0.45 : 1);

    if (enemy.type === "boss") {
      const stop = config.WORLD.wallY - config.BOSS_STOP_GAP;
      // Trùm lao nhanh vào tầm nhìn rồi mới bò chậm
      if (enemy.y < 250) enemy.y += 130 * dt;
      else if (enemy.y < stop) enemy.y = Math.min(stop, enemy.y + speed * dt);
      else {
        enemy.attack -= dt;
        if (enemy.attack <= 0) {
          enemy.attack = config.BOSS_ATTACK_EVERY;
          if (breach(enemy.def.damage, xOf(enemy))) note(enemy);
        }
      }
      return;
    }

    enemy.y += speed * dt;
    if (enemy.y + enemy.size * 0.35 < config.WORLD.wallY) return;
    if (breach(enemy.def.damage, xOf(enemy))) {
      note(enemy);
      enemy.dead = true;
    } else {
      kill(enemy);
    }
  }

  /* ---------- Mục tiêu đang ngắm ---------- */

  const targets = () => state.enemies.filter(isTargetable).sort((a, b) => b.y - a.y);

  function refocus() {
    const current = state.enemies.find((enemy) => enemy.id === state.focusId);
    if (!current || !isTargetable(current)) state.focusId = targets()[0]?.id ?? null;
  }

  const findEnemy = (id) => state.enemies.find((enemy) => enemy.id === id);

  /* ---------- Vòng đợt ---------- */

  function finish(phase) {
    state.phase = phase;
    if (phase === "lost") state.enemies.forEach((enemy) => !enemy.dead && note(enemy));
    state.focusId = null;
    world.sound(phase === "won" ? "win" : "lose");
    emit({ type: "finish" });
  }

  function advanceWave(dt) {
    if (state.phase === "intro") {
      state.phaseTime -= dt;
      if (state.phaseTime > 0) return;
      state.phase = "fight";
      state.queue = planWave(state.wave, difficulty);
      state.spawnTimer = 0;
    }
    if (state.freeze <= 0 && state.queue.length) {
      // Sân trống thì không bắt người chơi ngồi chờ
      if (!state.enemies.length) state.spawnTimer = Math.min(state.spawnTimer, 0.9);
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawn(state.queue.shift());
        state.spawnTimer = difficulty.spawnEvery;
      }
    }
    if (state.queue.length || state.enemies.length || state.projectiles.length) return;
    state.score += 200 * state.wave;
    if (state.wave >= state.waves) {
      finish("won");
      return;
    }
    state.wave += 1;
    state.phase = "intro";
    state.phaseTime = INTRO;
    world.sound("wave");
    emit({ type: "wave" });
  }

  function update(dt) {
    state.effects = state.effects.filter((effect) => (effect.age += dt) < effect.life);
    for (const tank of state.tanks) tank.recoil = Math.max(0, tank.recoil - dt);
    if (isOver()) return;
    state.time += dt;
    state.shield = Math.max(0, state.shield - dt);
    state.freeze = Math.max(0, state.freeze - dt);
    state.boost = Math.max(0, state.boost - dt);
    for (const enemy of state.enemies) if (!enemy.dead) moveEnemy(enemy, dt);
    updateProjectiles(world, dt);
    updateUltimates(world, dt);
    state.enemies = state.enemies.filter((enemy) => !enemy.dead);
    if (state.wallHp <= 0) {
      finish("lost");
      return;
    }
    refocus();
    advanceWave(dt);
  }

  /* ---------- Hành động của người chơi ---------- */

  return {
    state,
    update,
    isOver,
    drainEvents() {
      const drained = events;
      events = [];
      return drained;
    },
    resize(next) {
      const ratio = next / state.width;
      for (const shot of state.projectiles) {
        shot.x *= ratio;
        shot.tx *= ratio;
      }
      for (const action of state.actions) {
        action.aim.x *= ratio;
        if (action.x !== undefined) action.x *= ratio;
      }
      for (const effect of state.effects) effect.x *= ratio;
      state.width = next;
    },
    entryOf,
    answersOf,
    /** Các mục tiêu đang chờ đáp án, con gấp nhất đứng trước. */
    targets,
    focus(id) {
      const enemy = findEnemy(id);
      if (enemy && isTargetable(enemy)) state.focusId = id;
    },
    cycleFocus(step = 1) {
      const list = targets();
      if (!list.length) return;
      const index = list.findIndex((enemy) => enemy.id === state.focusId);
      state.focusId = list[(index + step + list.length) % list.length].id;
    },
    /** Người chơi trả lời đúng cho con `id`: cả đội hình khai hỏa. */
    answer(id) {
      const enemy = findEnemy(id);
      if (isOver() || !enemy || !isTargetable(enemy)) return false;
      const boosted = state.boost > 0;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correct += 1;
      state.score += ANSWER_SCORE * Math.min(MAX_MULTIPLIER, state.combo);
      for (const tank of state.tanks) {
        const before = tank.rage;
        tank.rage = Math.min(100, tank.rage + tank.def.ragePerHit);
        if (before < 100 && tank.rage >= 100) world.sound("ready");
      }
      fireVolley(world, enemy, boosted && enemy.type !== "boss" ? 2 : 1, boosted ? 2 : 1);
      if (enemy.stage + 1 < stagesOf(entryOf(enemy))) enemy.stage += 1;
      else {
        enemy.wordIndex += 1;
        enemy.stage = 0;
      }
      if (state.combo % config.COMBO_ITEM_EVERY === 0) grantItem(xOf(enemy), enemy.y);
      refocus();
      return true;
    },
    /** Người chơi phải nghe mẫu: từ đó cần ôn thêm. */
    askedForHelp(id) {
      const enemy = findEnemy(id);
      if (enemy) note(enemy);
    },
    castUltimate(slot) {
      const tank = state.tanks[slot];
      return Boolean(!isOver() && tank && startUltimate(world, tank));
    },
    activateItem(id) {
      if (isOver() || !state.items[id]) return false;
      state.items[id] -= 1;
      if (id === "repair") {
        state.wallHp = Math.min(100, state.wallHp + config.REPAIR_AMOUNT);
        state.shield = config.SHIELD_SECONDS;
        world.sound("heal");
      } else if (id === "rage") {
        for (const tank of state.tanks) tank.rage = 100;
        world.sound("ready");
      } else if (id === "emp") {
        state.freeze = config.FREEZE_SECONDS;
        world.fx("shockwave", state.width / 2, config.WORLD.height / 2, { life: 0.8, radius: state.width, color: "#bae6fd" });
        world.sound("freeze");
      } else {
        state.boost = config.BOOST_SECONDS;
        world.sound("boost");
      }
      return true;
    },
    result() {
      const attempts = state.correct + state.wrong;
      return {
        completed: state.phase === "won",
        score: state.score,
        correct: state.correct,
        maxCombo: state.maxCombo,
        accuracy: attempts ? Math.round((state.correct * 100) / attempts) : null,
        timeMs: Math.round(state.time * 1000),
        wave: state.wave,
        waves: state.waves,
        review: [...review.values()],
      };
    },
    isBossWave: () => isBossWave(state.wave),
  };
}
