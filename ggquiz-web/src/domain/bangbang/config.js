/** Thông số của "Chiến Cơ Huyền Thoại". Chỉ có số và mã; chữ hiển thị nằm ở components/games/bangbang/labels.js. */

export const WORLD = {
  height: 900,
  minWidth: 540,
  maxWidth: 2200,
  /** Vạch hàng rào điện: quái chạm vạch là phá chốt chặn. */
  wallY: 712,
  tankY: 772,
  /** Quái xuất hiện ở đây để khung đề còn chỗ nằm phía trên. */
  spawnY: 135,
};

/** Đường dẫn ảnh trong public/games/bang-bang/. */
export const SPRITE_NAMES = ["pegasus", "ironman", "panda", "gundam3", "alien-scout", "alien-boss", "battlefield-bg"];

/**
 * `ragePerHit`: nộ nhận được mỗi đáp án đúng (đầy ở 100).
 * `shots`: số viên mỗi loạt bắn thường; `bullet`: kiểu đạn.
 */
export const TANKS = [
  { id: "pegasus", name: "Pegasus", sprite: "pegasus", color: "#7dd3fc", bullet: "orb", shots: 1, speed: 1700, ragePerHit: 13, ultimate: "comet" },
  { id: "ironman", name: "Iron Man", sprite: "ironman", color: "#f43f5e", bullet: "slug", shots: 4, speed: 1800, ragePerHit: 12, ultimate: "bombard" },
  { id: "panda", name: "Panda", sprite: "panda", color: "#4ade80", bullet: "bamboo", shots: 1, speed: 1400, ragePerHit: 14, ultimate: "dragon" },
  { id: "gundam", name: "Gundam III", sprite: "gundam3", color: "#60a5fa", bullet: "laser", shots: 2, speed: 2200, ragePerHit: 11, ultimate: "beam" },
];

export const findTank = (id) => TANKS.find((tank) => tank.id === id);

/** `steps`: số đáp án đúng để hạ; `damage`: phần trăm tường mất khi quái chạm vạch. */
export const ENEMIES = {
  scout: { sprite: "alien-scout", size: 104, steps: 1, speed: 1, damage: 10, score: 100, filter: null },
  swift: { sprite: "alien-scout", size: 84, steps: 1, speed: 1.55, damage: 8, score: 140, filter: "hue-rotate(95deg) saturate(1.3)" },
  armored: { sprite: "alien-scout", size: 134, steps: 2, speed: 0.72, damage: 18, score: 220, filter: "hue-rotate(-75deg) brightness(0.9)" },
  boss: { sprite: "alien-boss", size: 300, steps: 0, speed: 0.3, damage: 16, score: 1500, filter: null },
};

export const BOSS_EVERY = 5;
export const BOSS_ATTACK_EVERY = 3;
/** Trùm dừng cách vạch này rồi nã pháo vào tường. */
export const BOSS_STOP_GAP = 150;

export const DIFFICULTIES = {
  rookie: { waves: 5, speed: 21, spawnEvery: 6, baseCount: 2, growth: 0.5, bossCores: 3, escorts: 0 },
  commander: { waves: 10, speed: 30, spawnEvery: 4.2, baseCount: 3, growth: 0.55, bossCores: 4, escorts: 2 },
  nightmare: { waves: 10, speed: 41, spawnEvery: 2.8, baseCount: 4, growth: 0.9, bossCores: 5, escorts: 4 },
};

export const ITEM_IDS = ["repair", "rage", "emp", "firepower"];
export const ITEM_KEYS = { repair: "q", rage: "w", emp: "e", firepower: "r" };
export const MAX_ITEMS = 3;
export const ITEM_DROP_CHANCE = 0.14;
export const COMBO_ITEM_EVERY = 5;
export const REPAIR_AMOUNT = 25;
export const SHIELD_SECONDS = 8;
export const FREEZE_SECONDS = 4;
export const BOOST_SECONDS = 8;
