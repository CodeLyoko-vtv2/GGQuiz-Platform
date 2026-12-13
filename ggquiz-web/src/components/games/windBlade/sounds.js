// Tiếng động của "Phong Thần Kiếm", tổng hợp bằng Web Audio.
import { noise, notes, soundPlayer, tone } from "../synth";

/** Lưỡi thép xé gió rồi ngân nhẹ. */
function blade(ctx, at = 0, volume = 0.2, pitch = 1) {
  noise(ctx, { at, duration: 0.13, volume, from: 1800 * pitch, to: 7200 * pitch, q: 1.4 });
  tone(ctx, { at: at + 0.04, from: 2600 * pitch, to: 2200 * pitch, duration: 0.22, type: "triangle", volume: volume * 0.22 });
}

const EFFECTS = {
  // Phím cơ: tiếng tách ngắn, mỗi lần lệch cao độ một chút
  key: (ctx) => noise(ctx, { duration: 0.028, volume: 0.09, from: 2800 + Math.random() * 900, q: 3 }),
  wrong: (ctx) => notes(ctx, [180, 135], 0.06, { duration: 0.14, type: "square", volume: 0.045 }),
  strike: (ctx) => blade(ctx),
  tornado: (ctx) => {
    noise(ctx, { duration: 1.1, volume: 0.26, from: 260, to: 2400, q: 1.6 });
    tone(ctx, { from: 110, to: 320, duration: 0.9, type: "triangle", volume: 0.07 });
  },
  wall: (ctx) => {
    noise(ctx, { duration: 0.8, volume: 0.18, from: 3600, to: 5600, q: 7 });
    tone(ctx, { from: 620, to: 880, duration: 0.6, volume: 0.05 });
  },
  dash: (ctx) => noise(ctx, { duration: 0.2, volume: 0.2, from: 700, to: 4200, q: 1.2 }),
  ult: (ctx) => {
    tone(ctx, { from: 90, to: 420, duration: 0.75, type: "sawtooth", volume: 0.07 });
    noise(ctx, { duration: 0.75, volume: 0.12, from: 300, to: 2600, q: 2 });
  },
  impact: (ctx) => {
    tone(ctx, { from: 130, to: 34, duration: 0.7, volume: 0.34 });
    tone(ctx, { from: 74, to: 52, duration: 0.8, type: "sawtooth", volume: 0.12 });
    noise(ctx, { duration: 0.6, volume: 0.3, type: "lowpass", from: 1800, to: 90 });
  },
  slash: (ctx) => blade(ctx, 0, 0.24, 1.15),
  blocked: (ctx) => tone(ctx, { from: 1500, to: 2600, duration: 0.11, type: "triangle", volume: 0.08 }),
  cast: (ctx) => tone(ctx, { from: 260, to: 520, duration: 0.18, type: "triangle", volume: 0.045 }),
  hurt: (ctx) => {
    noise(ctx, { duration: 0.24, volume: 0.2, type: "lowpass", from: 900, to: 90 });
    tone(ctx, { from: 160, to: 55, duration: 0.28, volume: 0.24 });
  },
  coin: (ctx) => notes(ctx, [1319, 1760], 0.05, { duration: 0.12, type: "triangle", volume: 0.06 }),
  buy: (ctx) => notes(ctx, [784, 988, 1319], 0.06, { duration: 0.16, type: "triangle", volume: 0.09 }),
  hint: (ctx) => tone(ctx, { from: 990, to: 1480, duration: 0.16, volume: 0.07 }),
  boss: (ctx) => {
    for (let i = 0; i < 3; i += 1) tone(ctx, { at: i * 0.34, from: 440, to: 260, duration: 0.3, type: "square", volume: 0.05 });
  },
  bossdown: (ctx) => {
    noise(ctx, { duration: 0.9, volume: 0.24, type: "lowpass", from: 2600, to: 70 });
    notes(ctx, [523, 784, 1047], 0.12, { duration: 0.32, type: "triangle", volume: 0.09 });
  },
  wave: (ctx) => notes(ctx, [523, 659, 880], 0.09, { duration: 0.22, type: "triangle", volume: 0.08 }),
  win: (ctx) => notes(ctx, [523, 659, 784, 1047, 1319], 0.11, { duration: 0.3, type: "square", volume: 0.045 }),
  lose: (ctx) => notes(ctx, [392, 330, 262, 196], 0.17, { duration: 0.28, type: "sawtooth", volume: 0.05 }),
};

export const playWindSound = soundPlayer(EFFECTS);
