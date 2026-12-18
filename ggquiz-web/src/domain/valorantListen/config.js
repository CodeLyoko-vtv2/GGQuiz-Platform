/** Con số của "Javalorant". Đổi số thì chạy lại mô phỏng bằng engine.js để kiểm cân bằng. */

export const DIFFICULTIES = {
  // time + perChar * số ký tự đáp án = số giây trước khi địch nổ súng
  rookie: { maxAlive: 1, time: 30, perChar: 0.6, damage: 15, replays: Infinity, scoreRate: 1 },
  agent: { maxAlive: 2, time: 20, perChar: 0.4, damage: 22, replays: 3, scoreRate: 1.5 },
  radiant: { maxAlive: 3, time: 12, perChar: 0.25, damage: 32, replays: 1, scoreRate: 2.5 },
};

export const PLAYER = { hp: 100, armor: 25, maxArmor: 50 };

export const MAGAZINE = 10;
export const BURST = 3;
export const RELOAD_SECONDS = 1.1;

export const SKILL_IDS = ["sonar", "flash", "shield", "storm"];
/** `cost`: số lần bắn trúng để nạp đầy. `ready`: đầy sẵn khi vào trận. */
export const SKILLS = {
  sonar: { cost: 1, ready: true },
  flash: { cost: 2 },
  shield: { cost: 2 },
  storm: { cost: 5 },
};
export const FLASH_SECONDS = 4;
export const SONAR_SECONDS = 6;
export const SHIELD_ARMOR = 25;
export const STORM_TARGETS = 2;

/** Múa bài ở mỗi 1/5 số thẻ bị hạ. */
export const MILESTONES = 5;
/** Chờ xem xong hiệu ứng hạ gục rồi mới múa bài. */
export const SHOWCASE_DELAY = 1.1;

export const LANES = 3;
export const FIRST_SPAWN = 0.8;
export const SPAWN_GAP = 2.2;
/** Không phát được giọng đọc thì đồng hồ của địch vẫn chạy sau ngần này giây. */
export const ARM_FAILSAFE = 6;

export const RATES = [0.8, 1, 1.2];
