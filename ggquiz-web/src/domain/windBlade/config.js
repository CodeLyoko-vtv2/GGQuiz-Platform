/** Toàn bộ số liệu cân bằng của "Phong Thần Kiếm" (hàm và hằng thuần túy). */

/** Diện tích sân không đổi; chiều rộng theo tỉ lệ màn hình. */
export const WORLD_AREA = 1600 * 900;
export const WORLD_WIDTH = { min: 760, max: 2100 };

/** Mỗi trận tối đa bấy nhiêu thẻ; bộ ít thẻ thì lặp lại cho đủ nhịp. */
export const MAX_CARDS = 40;
export const MIN_WORDS = 12;

export const HERO = { maxHp: 100, speed: 270, radius: 26 };

/** Một từ gõ đúng gỡ đúng một lớp máu. */
export const LAYER = 100;
export const RAGE_MAX = 100;
export const RAGE_PER_WORD = 12;

export const SKILL_IDS = ["wall", "dash", "ult"];
export const WALL = { cooldown: 14, duration: 4, length: 340, offset: 95 };
export const DASH = { cooldown: 7, distance: 260, duration: 0.18, refundEvery: 2 };
export const ULT = { cooldown: 12, radius: 290, charge: 0.8, slashes: 6, gap: 0.17, airborne: 2.2, bossLayers: 2 };
export const TORNADO = { every: 3, speed: 760, radius: 85, life: 3.2, airborne: 1.5, damage: LAYER };

export const MINIONS = {
  melee: { speed: 88, reach: 84, damage: 7, cooldown: 1.5, windup: 0.45, gold: 25 },
  caster: { speed: 76, range: 420, damage: 9, cooldown: 3.6, windup: 0.6, gold: 25, orbSpeed: 185, orbRadius: 16 },
};

export const BOSS_KINDS = ["blade", "shade"];
export const BOSS_GOLD = 300;

/** Kẻ Lưu Đầy: lướt ba nhịp, chấn khí làm choáng, ba luồng kiếm sóng. */
export const BLADE = {
  speed: 100,
  keep: 230,
  rest: 2.4,
  rotation: ["triple", "waves", "burst", "waves"],
  triple: { hops: 3, hop: 0.24, pause: 0.22, distance: 150, contact: 6, radius: 140, windup: 0.45, damage: 16 },
  burst: { radius: 175, windup: 0.9, damage: 12, stun: 0.8 },
  waves: { spread: 0.38, windup: 1.2, speed: 640, radius: 40, damage: 18, length: 900 },
};

/** Kẻ Về Từ Cõi Chết: khí chữ thập, quét hồn hình quạt, đoạn tuyến xuyên sân. */
export const SHADE = {
  speed: 92,
  keep: 320,
  rest: 2.6,
  rotation: ["cross", "sweep", "line", "cross"],
  cross: { windup: 0.7, speed: 430, radius: 46, damage: 18 },
  sweep: { radius: 290, half: 0.7, windup: 0.85, damage: 16 },
  line: { width: 130, windup: 1.4, damage: 30 },
};

export const ITEMS = {
  chain: { price: 300, targets: 2, damage: LAYER / 2, reach: 480 },
  lifesteal: { price: 400, heal: 15 },
  boots: { price: 250, speed: 1.3, cooldown: 0.7 },
};
export const ITEM_IDS = Object.keys(ITEMS);

/** Hồi máu khi sang đợt mới. */
export const WAVE_HEAL = 15;

export const DIFFICULTIES = {
  iron: { speed: 0.62, spawnGap: 3.2, waveSize: 5, bossLayers: 2, bossEvery: 3, lead: 0, damage: 0.65, windup: 1.4, maxAlive: 4 },
  diamond: { speed: 1, spawnGap: 2.2, waveSize: 7, bossLayers: 3, bossEvery: 2, lead: 0.6, damage: 1, windup: 1, maxAlive: 6 },
  challenger: { speed: 1.25, spawnGap: 1.3, waveSize: 9, bossLayers: 3, bossEvery: 1, lead: 0.85, damage: 1.15, windup: 0.85, maxAlive: 9 },
};
