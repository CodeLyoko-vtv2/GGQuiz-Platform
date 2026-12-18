// Tiếng hiệu ứng của agent, hạng, GGCoin và Siêu thú, tổng hợp bằng Web Audio.
// audioContext() trả null khi công tắc âm thanh trên thanh đầu trang đang tắt, nên mọi tiếng ở đây
// đều tôn trọng công tắc đó.
import { audioContext, noise, tone } from "./uiSound";

const chord = (ctx, pitches, { at = 0, step = 0.08, duration = 0.5, volume = 0.035, type = "triangle" } = {}) =>
  pitches.forEach((pitch, index) => tone(ctx, { at: at + index * step, from: pitch, duration, volume, type }));

const SOUNDS = {
  // Chốt chọn agent: hai tiếng khóa đanh rồi một xung chiến thuật
  lockin: (ctx) => {
    noise(ctx, { duration: 0.04, volume: 0.24, from: 3400, q: 4 });
    noise(ctx, { at: 0.07, duration: 0.06, volume: 0.2, from: 1700, q: 3 });
    tone(ctx, { at: 0.07, from: 180, to: 90, duration: 0.16, type: "triangle", volume: 0.16 });
    tone(ctx, { at: 0.13, from: 620, to: 1500, duration: 0.14, type: "square", volume: 0.035 });
    tone(ctx, { at: 0.27, from: 1500, duration: 0.22, type: "square", volume: 0.025 });
  },
  // Kèn mừng lên hạng
  rankup: (ctx) => {
    chord(ctx, [392, 523, 659], { step: 0.13, duration: 0.2, volume: 0.05, type: "sawtooth" });
    chord(ctx, [523, 659, 784, 1047], { at: 0.42, step: 0, duration: 1.1, volume: 0.03, type: "sawtooth" });
    tone(ctx, { from: 98, to: 131, duration: 0.6, type: "triangle", volume: 0.14 });
    noise(ctx, { at: 0.42, duration: 0.8, volume: 0.05, from: 2000, to: 9000, q: 3 });
  },
  // Tìm thấy người trên bảng xếp hạng
  found: (ctx) => {
    noise(ctx, { duration: 0.18, volume: 0.07, from: 900, to: 5200, q: 4 });
    chord(ctx, [784, 1175, 1568], { at: 0.06, step: 0.07, duration: 0.45, volume: 0.045 });
  },
  // Đồng xu rơi vào túi
  coin: (ctx) => {
    tone(ctx, { from: 988, duration: 0.08, type: "square", volume: 0.03 });
    tone(ctx, { at: 0.08, from: 1319, duration: 0.28, type: "square", volume: 0.028 });
  },
  // Vòng triệu hồi bung ra rồi khóa lại
  summon: (ctx) => {
    tone(ctx, { from: 110, to: 660, duration: 0.45, type: "sawtooth", volume: 0.045, lowpass: 1800 });
    noise(ctx, { duration: 0.45, volume: 0.09, from: 300, to: 4200, q: 3 });
    noise(ctx, { at: 0.45, duration: 0.05, volume: 0.24, from: 2200, q: 4 });
    chord(ctx, [659, 988], { at: 0.48, step: 0.06, duration: 0.5 });
  },
  // Chuỗi nốt đi lên theo cột sáng
  levelup: (ctx) => {
    chord(ctx, [523, 587, 659, 784, 880, 1047, 1319], { step: 0.07, duration: 0.3, volume: 0.04 });
    noise(ctx, { duration: 0.6, volume: 0.05, from: 800, to: 7000, q: 5 });
  },
  // Vòng pha lê khi thêm sao
  starup: (ctx) => {
    chord(ctx, [1568, 2093, 2637, 3136], { step: 0.09, duration: 0.8, volume: 0.028, type: "sine" });
    tone(ctx, { at: 0.36, from: 4186, duration: 1.1, volume: 0.016 });
  },
  // Dồn điện rồi bùng nổ
  powersurge: (ctx) => {
    tone(ctx, { from: 70, to: 900, duration: 0.7, type: "sawtooth", volume: 0.06, lowpass: 1600 });
    noise(ctx, { duration: 0.7, volume: 0.1, from: 500, to: 5000, q: 6, grain: 0.006 });
    noise(ctx, { at: 0.7, duration: 0.4, volume: 0.24, type: "lowpass", from: 2400, to: 200 });
    tone(ctx, { at: 0.7, from: 140, to: 45, duration: 0.5, type: "triangle", volume: 0.18 });
  },
  // Gom năng lượng rồi nổ thành linh thú mới
  fusion: (ctx) => {
    tone(ctx, { from: 120, to: 1400, duration: 1.3, type: "sawtooth", volume: 0.04, lowpass: 2600 });
    tone(ctx, { from: 180, to: 2100, duration: 1.3, type: "sine", volume: 0.03 });
    noise(ctx, { at: 1.3, duration: 0.6, volume: 0.24, type: "lowpass", from: 3200, to: 180 });
    chord(ctx, [523, 784, 1047, 1568], { at: 1.34, step: 0.05, duration: 1, volume: 0.035 });
  },
  // Giáp mở cánh: các chốt kim loại bật lần lượt
  castoff: (ctx) => {
    [0, 0.07, 0.14].forEach((at, index) =>
      noise(ctx, { at, duration: 0.035, volume: 0.22, from: 4200 - index * 700, q: 8 })
    );
    tone(ctx, { at: 0.14, from: 300, to: 120, duration: 0.18, type: "square", volume: 0.05 });
  },
  // Clock-Up: khóa cơ khí rồi tăng tốc điện
  clockup: (ctx) => {
    noise(ctx, { duration: 0.05, volume: 0.26, from: 1900, q: 5 });
    tone(ctx, { from: 140, to: 70, duration: 0.12, type: "square", volume: 0.08 });
    tone(ctx, { at: 0.12, from: 220, to: 3200, duration: 0.5, type: "sawtooth", volume: 0.04, lowpass: 3600 });
    [0.16, 0.24, 0.3, 0.35, 0.39, 0.42].forEach((at) =>
      noise(ctx, { at, duration: 0.02, volume: 0.14, from: 5200, q: 6 })
    );
  },
  // Xiềng xích / lưới khóa vỡ tung
  lockbreak: (ctx) => {
    noise(ctx, { duration: 0.06, volume: 0.26, from: 3600, q: 6 });
    noise(ctx, { at: 0.08, duration: 0.45, volume: 0.22, type: "lowpass", from: 3000, to: 260, grain: 0.008 });
    chord(ctx, [659, 988, 1319], { at: 0.22, step: 0.07, duration: 0.6 });
  },
  // Rương rung rồi bật nắp
  chestshake: (ctx) => {
    [0, 0.17, 0.34, 0.51, 0.68].forEach((at, index) => {
      noise(ctx, { at, duration: 0.07, volume: 0.12 + index * 0.02, type: "lowpass", from: 700 });
      tone(ctx, { at, from: 130 + index * 18, to: 90, duration: 0.08, type: "square", volume: 0.035 });
    });
  },
  reward: (ctx) => {
    noise(ctx, { duration: 0.3, volume: 0.16, from: 900, to: 8000, q: 2 });
    chord(ctx, [523, 659, 784, 1047], { step: 0.09, duration: 0.35, volume: 0.05 });
    chord(ctx, [1047, 1319, 1568, 2093], { at: 0.42, step: 0.03, duration: 1.1, volume: 0.028, type: "sine" });
  },
  // Lồng kính tích năng lượng rồi vỏ trứng nứt
  hatch: (ctx) => {
    tone(ctx, { from: 90, to: 720, duration: 2.2, type: "sawtooth", volume: 0.04, lowpass: 1500 });
    noise(ctx, { duration: 2.2, volume: 0.06, from: 300, to: 3800, q: 7, grain: 0.01 });
    [1.2, 1.65, 2.0].forEach((at) => noise(ctx, { at, duration: 0.04, volume: 0.22, from: 2600, q: 8 }));
    noise(ctx, { at: 2.25, duration: 0.5, volume: 0.24, type: "lowpass", from: 3400, to: 220 });
    chord(ctx, [659, 880, 1175, 1760], { at: 2.3, step: 0.07, duration: 0.9, volume: 0.04 });
  },
  // Pháo hoa sinh nhật: rít lên rồi nổ lách tách
  fireworks: (ctx) => {
    [0, 0.55, 1.05].forEach((at, index) => {
      tone(ctx, { at, from: 500 + index * 90, to: 1900, duration: 0.3, type: "sine", volume: 0.025 });
      noise(ctx, { at: at + 0.3, duration: 0.5, volume: 0.2, type: "lowpass", from: 2600, to: 300 });
      noise(ctx, { at: at + 0.42, duration: 0.45, volume: 0.07, from: 5200, q: 2, grain: 0.012 });
    });
  },
  // Tiếng kêu của linh thú cơ giáp (MECHA_SPECIES.cry trong domain/mechaFusion.js)
  // Bọ cánh cứng: cánh rung rè rè rồi chốt giáp
  buzz: (ctx) => {
    tone(ctx, { from: 180, to: 220, duration: 0.5, type: "sawtooth", volume: 0.035, lowpass: 1400 });
    noise(ctx, { duration: 0.5, volume: 0.06, from: 2400, q: 10, grain: 0.004 });
    noise(ctx, { at: 0.5, duration: 0.04, volume: 0.2, from: 3600, q: 6 });
  },
  // Sư tử: tiếng gầm trầm có lẫn tiếng máy
  roar: (ctx) => {
    tone(ctx, { from: 160, to: 70, duration: 0.9, type: "sawtooth", volume: 0.07, lowpass: 900 });
    noise(ctx, { duration: 0.9, volume: 0.14, type: "lowpass", from: 1400, to: 300, grain: 0.01 });
    tone(ctx, { at: 0.05, from: 240, to: 110, duration: 0.7, type: "square", volume: 0.025, lowpass: 700 });
  },
  // Cá mập: hai nhịp sóng siêu âm vọng dưới nước
  sonar: (ctx) => {
    [0, 0.32].forEach((at, index) => {
      tone(ctx, { at, from: 1400 - index * 200, to: 900, duration: 0.5, type: "sine", volume: 0.05 });
      noise(ctx, { at, duration: 0.3, volume: 0.04, type: "lowpass", from: 600, to: 200 });
    });
  },
  // Đại bàng: tiếng rít cao rồi gió lướt cánh
  screech: (ctx) => {
    tone(ctx, { from: 2600, to: 1700, duration: 0.45, type: "sawtooth", volume: 0.025, lowpass: 5200 });
    tone(ctx, { at: 0.04, from: 3100, to: 2100, duration: 0.4, type: "triangle", volume: 0.02 });
    noise(ctx, { at: 0.3, duration: 0.4, volume: 0.08, from: 900, to: 3000, q: 2 });
  },
  // Bò tót: hai cú dậm móng thép rồi hơi xả
  stomp: (ctx) => {
    [0, 0.22].forEach((at) => {
      tone(ctx, { at, from: 110, to: 40, duration: 0.22, type: "triangle", volume: 0.2 });
      noise(ctx, { at, duration: 0.08, volume: 0.18, type: "lowpass", from: 900 });
    });
    noise(ctx, { at: 0.45, duration: 0.5, volume: 0.09, from: 3000, to: 1200, q: 1 });
  },
  // Cọp trắng: gầm gừ rồi tiếng lưỡi kiếm băng
  growl: (ctx) => {
    tone(ctx, { from: 120, to: 90, duration: 0.6, type: "sawtooth", volume: 0.06, lowpass: 600 });
    noise(ctx, { duration: 0.6, volume: 0.1, type: "lowpass", from: 700, to: 250, grain: 0.02 });
    tone(ctx, { at: 0.55, from: 2800, to: 4200, duration: 0.3, type: "sine", volume: 0.025 });
    noise(ctx, { at: 0.55, duration: 0.25, volume: 0.06, from: 6000, q: 6 });
  },
  // Huyết Dơi Bá Tước: hồi chuông lâu đài trầm vang, rồi đôi cánh áo choàng phất mạnh
  toll: (ctx) => {
    chord(ctx, [98, 196, 294.7, 466], { step: 0, duration: 1.4, volume: 0.03, type: "sine" });
    tone(ctx, { from: 147, to: 140, duration: 1.2, type: "triangle", volume: 0.07, lowpass: 900 });
    [0.55, 0.72].forEach((at) => noise(ctx, { at, duration: 0.14, volume: 0.15, type: "lowpass", from: 700, to: 220 }));
    tone(ctx, { at: 0.62, from: 2400, to: 3100, duration: 0.12, type: "triangle", volume: 0.018 });
  },
  // Huyết Dơi nhấc cuộn giấy bay đi
  wings: (ctx) => {
    [0, 0.14, 0.28].forEach((at) =>
      noise(ctx, { at, duration: 0.11, volume: 0.14, type: "lowpass", from: 900, to: 300 })
    );
    tone(ctx, { at: 0.1, from: 1900, to: 2600, duration: 0.09, type: "triangle", volume: 0.02 });
  },
};

export function playFx(name) {
  try {
    const ctx = audioContext();
    if (ctx) SOUNDS[name]?.(ctx);
  } catch {
    // Không phát được tiếng thì giao diện vẫn hoạt động bình thường
  }
}
