/** Gây sát thương, hạ địch và trả từ về hàng chờ (hàm thuần túy trên `battle`). */
import { BOSS_GOLD, ITEMS, LAYER, MINIONS } from "./config.js";

export const isBoss = (enemy) => enemy.kind === "blade" || enemy.kind === "shade";

export const findEnemy = (battle, id) => battle.state.enemies.find((enemy) => enemy.id === id);

export function heal(battle, amount) {
  const { hero } = battle.state;
  hero.hp = Math.min(hero.maxHp, hero.hp + amount);
}

/** `typed`: người chơi gõ đúng. Còn lại là chiêu quét: từ quay lại hàng chờ để vẫn được luyện. */
export function killEnemy(battle, enemy, typed) {
  const { state, queue, emit } = battle;
  const index = state.enemies.indexOf(enemy);
  if (index < 0) return;
  state.enemies.splice(index, 1);
  if (state.lockId === enemy.id) state.lockId = null;
  const boss = isBoss(enemy);
  const gold = boss ? BOSS_GOLD : MINIONS[enemy.kind].gold;
  state.gold += gold;
  state.stats.kills += 1;
  if (boss) state.stats.bossKills += 1;
  if (!typed) queue.push(enemy.word);
  if (typed && state.items.lifesteal) heal(battle, ITEMS.lifesteal.heal);
  emit({ type: "kill", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y, gold, boss });
}

/**
 * Chiêu và trang bị: tướng luôn còn lớp máu cuối (chỉ từ gõ đúng mới kết liễu được);
 * lính hết máu khi đang bị hất tung thì gục lúc chạm đất.
 */
export function damageByAbility(battle, enemy, amount) {
  enemy.flash = 0.25;
  if (isBoss(enemy)) {
    enemy.hp = Math.max(Math.min(enemy.hp, LAYER), enemy.hp - amount);
    return;
  }
  enemy.hp -= amount;
  if (enemy.hp > 0) return;
  if (enemy.airborne > 0) enemy.doomed = true;
  else killEnemy(battle, enemy, false);
}

export function launch(enemy, seconds) {
  enemy.airborne = Math.max(enemy.airborne, seconds);
  // Đang ra chiêu thì bị ngắt, vùng cảnh báo biến mất theo
  enemy.action = null;
}

export function hurtHero(battle, damage, { stun = 0 } = {}) {
  const { state, rules, emit } = battle;
  const { hero } = state;
  if (state.phase !== "playing" || hero.dash || state.ult) return;
  const amount = Math.round(damage * rules.damage);
  hero.hp = Math.max(0, hero.hp - amount);
  hero.flash = 0.3;
  if (stun) hero.stun = Math.max(hero.stun, stun);
  state.combo = 0;
  emit({ type: "hurt", amount, stun: Boolean(stun), x: hero.x, y: hero.y });
  if (hero.hp > 0) return;
  state.phase = "lost";
  emit({ type: "lose" });
}
