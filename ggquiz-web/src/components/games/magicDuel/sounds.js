// Tiếng động của "Đấu Trường Bài Ma Thuật", tổng hợp bằng Web Audio. `at`: phát trễ bao nhiêu giây.
import { noise, notes, soundPlayer, tone } from "../synth";

/** Lá bài đập xuống bàn: tiếng "bốp" trầm kèm tiếng giấy. */
function slam(ctx, at) {
  noise(ctx, { at, duration: 0.09, volume: 0.3, type: "lowpass", from: 2400, to: 300 });
  tone(ctx, { at, from: 180, to: 60, duration: 0.14, volume: 0.28 });
}

/** Sấm: tiếng nổ chói rồi rền dần. */
function thunder(ctx, at) {
  noise(ctx, { at, duration: 0.12, volume: 0.3, type: "highpass", from: 2600 });
  noise(ctx, { at: at + 0.06, duration: 1.1, volume: 0.32, type: "lowpass", from: 900, to: 60 });
  tone(ctx, { at, from: 120, to: 38, duration: 0.9, type: "sawtooth", volume: 0.1 });
}

const EFFECTS = {
  slam,
  correct: (ctx, at) => notes(ctx, [659, 988], 0.07, { at, duration: 0.16, type: "triangle", volume: 0.1 }),
  // Chặt bài: hai lưỡi thép chạm nhau
  counter: (ctx, at) => {
    noise(ctx, { at, duration: 0.14, volume: 0.24, from: 2200, to: 7600, q: 1.5 });
    notes(ctx, [1760, 2349], 0.04, { at: at + 0.05, duration: 0.22, type: "square", volume: 0.04 });
  },
  wrong: (ctx, at) => notes(ctx, [180, 135], 0.07, { at, duration: 0.16, type: "square", volume: 0.05 }),
  // Điểm gốc nhảy số
  tick: (ctx, at) => tone(ctx, { at, from: 1650, duration: 0.035, type: "square", volume: 0.035 }),
  settle: (ctx, at) => tone(ctx, { at, from: 880, to: 440, duration: 0.28, type: "square", volume: 0.045 }),
  damage: (ctx, at) => {
    noise(ctx, { at, duration: 0.3, volume: 0.28, type: "lowpass", from: 1100, to: 80 });
    tone(ctx, { at, from: 170, to: 48, duration: 0.34, volume: 0.28 });
  },
  heal: (ctx, at) => notes(ctx, [523, 659, 784, 1047], 0.08, { at, duration: 0.3, volume: 0.08 }),
  magic: (ctx, at) => {
    noise(ctx, { at, duration: 0.9, volume: 0.1, from: 900, to: 5200, q: 5 });
    notes(ctx, [392, 587, 784, 1175], 0.09, { at, duration: 0.35, type: "triangle", volume: 0.08 });
  },
  fire: (ctx, at) => {
    noise(ctx, { at, duration: 1, volume: 0.26, from: 320, to: 1700, q: 0.8 });
    tone(ctx, { at, from: 90, to: 260, duration: 0.8, type: "sawtooth", volume: 0.07 });
  },
  titan: (ctx, at) => {
    tone(ctx, { at, from: 130, to: 34, duration: 0.8, volume: 0.36 });
    noise(ctx, { at, duration: 0.7, volume: 0.3, type: "lowpass", from: 1600, to: 90 });
  },
  thunder,
  piece: (ctx, at) => notes(ctx, [784, 1047, 1568], 0.1, { at, duration: 0.3, type: "triangle", volume: 0.09 }),
  eye: (ctx, at) => tone(ctx, { at, from: 520, to: 1560, duration: 0.6, volume: 0.09 }),
  support: (ctx, at) => notes(ctx, [988, 1319], 0.08, { at, duration: 0.2, volume: 0.07 }),
  // Nhạc hiệu phong ấn hoàn tất
  seal: (ctx, at) => {
    thunder(ctx, at);
    notes(ctx, [392, 523, 659, 784], 0.16, { at: at + 0.2, duration: 0.4, type: "square", volume: 0.05 });
    [1047, 1319, 1568].forEach((from) => tone(ctx, { at: at + 0.95, from, duration: 1.4, type: "triangle", volume: 0.06 }));
  },
  win: (ctx, at) => notes(ctx, [523, 659, 784, 1047, 1319], 0.11, { at, duration: 0.3, type: "square", volume: 0.045 }),
  lose: (ctx, at) => notes(ctx, [392, 330, 262, 196], 0.17, { at, duration: 0.28, type: "sawtooth", volume: 0.05 }),
};

export const playDuelSound = soundPlayer(EFFECTS);

/** Tiếng riêng khi mỗi quái thú ra sân. */
export const MONSTER_SOUND = {
  mage: "magic",
  fairy: "heal",
  black: "fire",
  seal: "seal",
  crystal: "thunder",
  titan: "titan",
  storm: "thunder",
  sun: "fire",
};
