/**
 * Mô phỏng một trận "Javalorant" (không đụng DOM, chạy được bằng Node).
 * Mỗi thẻ là một kẻ địch; địch nổ súng được thì lùi về và thẻ xếp lại cuối hàng.
 *
 * `judge(typed, entry)`: "exact" (gõ đúng), "partial" (đang gõ đúng hướng) hoặc null.
 * `update()` và các lệnh sinh sự kiện, màn hình lấy bằng `drainEvents()`.
 */
import {
  ARM_FAILSAFE, BURST, DIFFICULTIES, FIRST_SPAWN, FLASH_SECONDS, LANES, MAGAZINE, MILESTONES, PLAYER,
  RELOAD_SECONDS, SHIELD_ARMOR, SHOWCASE_DELAY, SKILL_IDS, SKILLS, SONAR_SECONDS, SPAWN_GAP, STORM_TARGETS,
} from "./config.js";

const ENEMY_TYPES = ["striker", "sentinel"];

export const shuffle = (items, random = Math.random) => {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
};

/** Số mạng cần đạt để múa bài. Bộ ít thẻ thì các mốc trùng nhau được gộp lại. */
export const milestonesOf = (total) =>
  [...new Set(Array.from({ length: MILESTONES }, (_, i) => Math.ceil((total * (i + 1)) / MILESTONES)))].filter(Boolean);

export function createMission({ entries, difficulty, judge, random = Math.random }) {
  const level = DIFFICULTIES[difficulty] || DIFFICULTIES.agent;
  const milestones = milestonesOf(entries.length);
  const events = [];
  const emit = (type, data) => events.push({ type, ...data });

  const state = {
    phase: "playing",
    total: entries.length,
    queue: shuffle(entries, random),
    enemies: [],
    hp: PLAYER.hp,
    armor: PLAYER.armor,
    blocking: false,
    ammo: MAGAZINE,
    reload: 0,
    skills: Object.fromEntries(SKILL_IDS.map((id) => [id, SKILLS[id].ready ? SKILLS[id].cost : 0])),
    flash: 0,
    sonar: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    kills: 0,
    correct: 0,
    failed: 0,
    time: 0,
    focusId: null,
    /** Thẻ đã thu, theo thứ tự hạ gục. */
    collected: [],
  };

  // Từ cần ôn: id thẻ -> { entry, reason, typed }
  const review = new Map();
  let serial = 0;
  let spawnIn = FIRST_SPAWN;
  let milestone = 0;
  let groupStart = 0;
  let showcaseIn = null;

  const find = (id) => state.enemies.find((enemy) => enemy.id === id);
  const busy = () => state.phase !== "playing" || showcaseIn !== null;
  const urgency = (a, b) => Number(b.armed) - Number(a.armed) || a.left - b.left || a.id - b.id;

  function refocus() {
    if (find(state.focusId)) return;
    state.focusId = [...state.enemies].sort(urgency)[0]?.id ?? null;
    if (state.focusId !== null) emit("focus", { id: state.focusId });
  }

  function spawn() {
    const taken = new Set(state.enemies.map((enemy) => enemy.lane));
    const free = Array.from({ length: LANES }, (_, lane) => lane).filter((lane) => !taken.has(lane));
    const lane = free[Math.floor(random() * free.length)];
    const entry = state.queue.shift();
    // Đáp án dài thì được thêm giờ gõ
    const shortest = Math.min(...entry.answers.map((answer) => [...answer.text].length));
    const limit = level.time + level.perChar * shortest;
    serial += 1;
    const enemy = {
      id: serial,
      entry,
      lane,
      type: ENEMY_TYPES[(serial - 1) % ENEMY_TYPES.length],
      limit,
      left: limit,
      armed: false,
      wait: ARM_FAILSAFE,
      age: 0,
      replays: level.replays,
      locked: false,
    };
    state.enemies.push(enemy);
    emit("spawn", { id: enemy.id, lane });
    refocus();
  }

  function remove(enemy) {
    state.enemies.splice(state.enemies.indexOf(enemy), 1);
  }

  function startReload() {
    if (state.reload > 0 || state.ammo >= MAGAZINE) return false;
    state.reload = RELOAD_SECONDS;
    emit("reload");
    return true;
  }

  function spendAmmo(count) {
    state.ammo = Math.max(0, state.ammo - count);
    if (!state.ammo) startReload();
  }

  function checkMilestone() {
    if (milestone >= milestones.length || state.kills < milestones[milestone]) return;
    while (milestone < milestones.length && state.kills >= milestones[milestone]) milestone += 1;
    showcaseIn = SHOWCASE_DELAY;
  }

  /** `by`: "answer" (người chơi gõ đúng) hoặc "storm" (chiêu cuối). */
  function kill(enemy, by) {
    remove(enemy);
    state.kills += 1;
    state.collected.push(enemy.entry);
    state.streak = (state.streak % 5) + 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const speed = enemy.left / enemy.limit;
    state.score += Math.round((100 + speed * 100) * level.scoreRate * (1 + 0.1 * (state.streak - 1)));
    if (by === "answer") {
      state.correct += 1;
      for (const id of SKILL_IDS) state.skills[id] = Math.min(SKILLS[id].cost, state.skills[id] + 1);
      spendAmmo(Math.min(BURST, state.ammo));
    }
    emit("kill", { id: enemy.id, entry: enemy.entry, streak: state.streak, by });
    refocus();
    checkMilestone();
  }

  /** Bắn kẻ địch `id`. Đang thay đạn thì khóa mục tiêu, nạp xong mới nổ. */
  function shoot(id) {
    const enemy = find(id);
    if (busy() || !enemy || enemy.locked) return false;
    state.focusId = id;
    if (state.reload > 0) {
      enemy.locked = true;
      return true;
    }
    kill(enemy, "answer");
    return true;
  }

  /**
   * Kẻ địch mà chuỗi đang gõ trúng, hoặc null. Khi chưa bấm Enter (`confirmed` = false) mà còn địch
   * khác có đáp án dài hơn bắt đầu bằng chuỗi này thì chưa bắn.
   */
  function resolve(typed, confirmed = false) {
    if (busy()) return null;
    const judged = state.enemies.filter((enemy) => !enemy.locked).map((enemy) => ({ enemy, verdict: judge(typed, enemy.entry) }));
    const hits = judged
      .filter((item) => item.verdict === "exact")
      .map((item) => item.enemy)
      .sort((a, b) => Number(b.id === state.focusId) - Number(a.id === state.focusId) || urgency(a, b));
    if (!hits.length || (!confirmed && judged.some((item) => item.verdict === "partial"))) return null;
    return hits[0].id;
  }

  /** Gõ sai rồi bắn: mất một viên, đứt chuỗi, ghi vào danh sách cần ôn. */
  function mistake(typed) {
    const enemy = find(state.focusId);
    if (busy() || !enemy) return;
    state.failed += 1;
    state.streak = 0;
    review.set(enemy.entry.id, { entry: enemy.entry, reason: "wrong", typed: String(typed).trim() });
    if (state.reload <= 0) spendAmmo(1);
    emit("mistake", { id: enemy.id });
  }

  function takeFire(enemy) {
    const { entry } = enemy;
    state.failed += 1;
    state.streak = 0;
    if (!review.has(entry.id)) review.set(entry.id, { entry, reason: "timeout", typed: "" });
    const blocked = state.blocking;
    if (blocked) state.blocking = false;
    else {
      const absorbed = Math.min(state.armor, level.damage);
      state.armor -= absorbed;
      state.hp = Math.max(0, state.hp - (level.damage - absorbed));
    }
    remove(enemy);
    state.queue.push(entry);
    emit("escape", { id: enemy.id, lane: enemy.lane, entry, blocked });
    if (!state.hp) {
      state.phase = "lost";
      emit("finish", { won: false });
      return;
    }
    refocus();
  }

  function update(delta) {
    if (state.phase !== "playing") return;
    state.time += delta;
    state.sonar = Math.max(0, state.sonar - delta);

    if (state.reload > 0) {
      state.reload = Math.max(0, state.reload - delta);
      if (!state.reload) {
        state.ammo = MAGAZINE;
        emit("reloaded");
        const locked = state.enemies.find((enemy) => enemy.locked);
        if (locked) kill(locked, "answer");
      }
    }

    if (showcaseIn !== null) {
      showcaseIn -= delta;
      if (showcaseIn <= 0) {
        showcaseIn = null;
        state.phase = "showcase";
        const group = state.collected.slice(groupStart);
        groupStart = state.collected.length;
        emit("showcase", {
          entries: group,
          percent: Math.round((state.kills / state.total) * 100),
          final: state.kills === state.total,
        });
      }
      return;
    }

    const stunned = state.flash > 0;
    state.flash = Math.max(0, state.flash - delta);
    for (const enemy of [...state.enemies]) {
      // Địch vừa ló ra lúc đang choáng vẫn phải hiện lên đủ
      if (!stunned || enemy.age < 0.4) enemy.age += delta;
      if (stunned || enemy.locked) continue;
      if (!enemy.armed) {
        enemy.wait -= delta;
        if (enemy.wait <= 0) enemy.armed = true;
        continue;
      }
      enemy.left -= delta;
      if (enemy.left <= 0) takeFire(enemy);
      if (state.phase !== "playing") return;
    }

    spawnIn -= delta;
    if (state.queue.length && state.enemies.length < level.maxAlive && (spawnIn <= 0 || !state.enemies.length)) {
      // Sân vừa trống thì vẫn chờ một nhịp ngắn cho người chơi kịp thở
      if (!state.enemies.length && spawnIn > FIRST_SPAWN) spawnIn = FIRST_SPAWN;
      if (spawnIn <= 0) {
        spawn();
        spawnIn = SPAWN_GAP;
      }
    }
  }

  const skillReady = (id) => state.skills[id] >= SKILLS[id].cost;

  function useSkill(id) {
    if (busy() || !skillReady(id)) return false;
    if (id !== "shield" && !state.enemies.length) return false;
    state.skills[id] = 0;
    emit("skill", { id });
    if (id === "sonar") state.sonar = SONAR_SECONDS;
    else if (id === "flash") state.flash = FLASH_SECONDS;
    else if (id === "shield") {
      state.armor = Math.min(PLAYER.maxArmor, state.armor + SHIELD_ARMOR);
      state.blocking = true;
    } else {
      for (const enemy of [...state.enemies].sort(urgency).slice(0, STORM_TARGETS)) kill(enemy, "storm");
    }
    return true;
  }

  function cycleFocus(step = 1) {
    if (busy() || state.enemies.length < 2) return;
    const order = [...state.enemies].sort((a, b) => a.lane - b.lane);
    const index = order.findIndex((enemy) => enemy.id === state.focusId);
    state.focusId = order[(index + step + order.length) % order.length].id;
    emit("focus", { id: state.focusId });
  }

  return {
    state,
    level,
    milestones,
    update,
    shoot,
    resolve,
    mistake,
    useSkill,
    skillReady,
    cycleFocus,
    reload: () => !busy() && startReload(),
    find,
    focus(id) {
      if (busy() || !find(id) || state.focusId === id) return false;
      state.focusId = id;
      emit("focus", { id });
      return true;
    },
    /** Người chơi đã nghe xong lần đầu: đồng hồ của địch bắt đầu chạy. */
    arm(id) {
      const enemy = find(id);
      if (enemy) enemy.armed = true;
    },
    /** Xin nghe lại; trả về false khi đã hết lượt. */
    askReplay(id) {
      const enemy = find(id);
      if (!enemy || !enemy.replays) return false;
      enemy.replays -= 1;
      return true;
    },
    /** Xem xong màn múa bài. */
    resume() {
      if (state.phase !== "showcase") return;
      if (state.kills === state.total) {
        state.phase = "won";
        emit("finish", { won: true });
        return;
      }
      state.phase = "playing";
      spawnIn = FIRST_SPAWN;
      refocus();
    },
    result() {
      const tries = state.correct + state.failed;
      return {
        completed: state.phase === "won",
        score: state.score,
        accuracy: tries ? Math.round((state.correct / tries) * 100) : null,
        kills: state.kills,
        total: state.total,
        maxCombo: state.bestStreak,
        timeMs: Math.round(state.time * 1000),
        review: [...review.values()],
      };
    },
    drainEvents: () => events.splice(0, events.length),
  };
}
