/**
 * Tiếng của con dơi canh cuộn Siêu thú hộ mệnh, tổng hợp bằng Web Audio. Dùng chung AudioContext và công tắc
 * loa trên thanh trên cùng (utils/uiSound): tắt loa thì không phát gì. Mỗi phong cách một chất tiếng.
 */
import { audioContext, noise, tone } from "./uiSound";
import { readUiStyle } from "./uiStylePrefs";

/** Một nhịp đập cánh: cụm hơi trầm và một tiếng "phập" thấp. */
function flap(ctx, at, volume = 1) {
  noise(ctx, { at, duration: 0.085, volume: 0.22 * volume, type: "lowpass", from: 720, to: 190 });
  tone(ctx, { at, from: 118, to: 54, duration: 0.09, type: "sine", volume: 0.09 * volume });
}

function flaps(ctx, { at = 0, count, step, from = 1, to = 1 }) {
  for (let i = 0; i < count; i += 1) {
    flap(ctx, at + i * step, from + ((to - from) * i) / Math.max(1, count - 1));
  }
}

/** Gió lướt: dải ồn đi từ `from` tới `to`. */
function whoosh(ctx, { at = 0, duration, from, to, volume = 0.09 }) {
  noise(ctx, { at, duration, volume, from, to, q: 0.8 });
}

/** Khớp răng cơ khí "cạch". */
function clack(ctx, at = 0) {
  noise(ctx, { at, duration: 0.022, volume: 0.34, from: 3600, q: 6 });
  tone(ctx, { at, from: 210, to: 80, duration: 0.05, type: "square", volume: 0.07 });
  noise(ctx, { at: at + 0.035, duration: 0.028, volume: 0.2, from: 1900, q: 5 });
}

const CHIRPS = {
  // Cyber-synth: hai tiếng quét vuông, đanh
  valorant: (ctx, at) => {
    tone(ctx, { at, from: 1700, to: 3600, duration: 0.07, type: "square", volume: 0.03 });
    tone(ctx, { at: at + 0.085, from: 2500, to: 4300, duration: 0.09, type: "square", volume: 0.03 });
    tone(ctx, { at: at + 0.085, from: 1250, to: 2150, duration: 0.09, type: "sawtooth", volume: 0.018, lowpass: 3200 });
  },
  // Ma pháp: tiếng kêu tròn, ngân như chuông
  fantasy: (ctx, at) => {
    tone(ctx, { at, from: 1180, to: 2360, duration: 0.11, volume: 0.05 });
    tone(ctx, { at: at + 0.1, from: 1980, to: 1568, duration: 0.3, type: "triangle", volume: 0.04 });
    tone(ctx, { at: at + 0.12, from: 2960, duration: 0.45, volume: 0.016 });
  },
};

const UNFURL = {
  // Màn hologram triển khai: quét năng lượng đi lên, vài xung dữ liệu
  valorant: (ctx) => {
    tone(ctx, { from: 190, to: 2300, duration: 0.42, type: "sawtooth", volume: 0.04, lowpass: 2400 });
    noise(ctx, { duration: 0.4, volume: 0.05, from: 700, to: 6500, q: 4 });
    [0.12, 0.2, 0.28, 0.36].forEach((at, i) =>
      tone(ctx, { at, from: 1500 + i * 260, duration: 0.035, type: "square", volume: 0.018 })
    );
    tone(ctx, { at: 0.42, from: 880, to: 1320, duration: 0.14, type: "triangle", volume: 0.05 });
  },
  // Giấy da cổ bung ra: lạo xạo trầm, trục gỗ chạm đáy, chuông pha lê
  fantasy: (ctx) => {
    noise(ctx, { duration: 0.46, volume: 0.26, type: "lowpass", from: 2400, to: 700, grain: 0.009 });
    noise(ctx, { duration: 0.4, volume: 0.08, from: 3200, to: 1500, q: 0.7, grain: 0.006 });
    noise(ctx, { at: 0.44, duration: 0.09, volume: 0.24, type: "lowpass", from: 380 });
    [1568, 2093].forEach((pitch, i) => tone(ctx, { at: 0.4 + i * 0.07, from: pitch, duration: 0.55, volume: 0.022 }));
  },
};

const FURL = {
  valorant: (ctx) => {
    tone(ctx, { from: 2000, to: 240, duration: 0.3, type: "sawtooth", volume: 0.035, lowpass: 2000 });
    noise(ctx, { at: 0.3, duration: 0.04, volume: 0.2, from: 1800, q: 3 });
  },
  fantasy: (ctx) => {
    noise(ctx, { duration: 0.32, volume: 0.22, type: "lowpass", from: 900, to: 2100, grain: 0.009 });
    noise(ctx, { at: 0.3, duration: 0.07, volume: 0.22, type: "lowpass", from: 420 });
  },
};

const SOUNDS = {
  // Bay vào: đập cánh dồn dập kèm gió, khớp với 0,6 giây bay
  arrive: (ctx) => {
    whoosh(ctx, { duration: 0.58, from: 320, to: 1900 });
    flaps(ctx, { count: 5, step: 0.11, from: 0.55, to: 1 });
  },
  // Đậu và ngậm chặt đầu cuộn
  dock: (ctx, style) => {
    flap(ctx, 0, 1.25);
    clack(ctx, 0.07);
    CHIRPS[style](ctx, 0.15);
  },
  unfurl: (ctx, style) => UNFURL[style](ctx),
  furl: (ctx, style) => FURL[style](ctx),
  // Bay đi: nhịp cánh nhỏ dần, gió tụt cao độ
  leave: (ctx) => {
    whoosh(ctx, { duration: 0.45, from: 1700, to: 340, volume: 0.085 });
    flaps(ctx, { count: 4, step: 0.105, from: 1, to: 0.4 });
  },
  // Được chạm vào: vỗ một nhịp rồi kêu ríu rít
  poke: (ctx, style) => {
    flap(ctx, 0, 0.9);
    CHIRPS[style](ctx, 0.08);
    CHIRPS[style](ctx, 0.3);
  },
};

/** name: "arrive" | "dock" | "unfurl" | "furl" | "leave" | "poke" */
export function playBatSound(name) {
  try {
    const ctx = audioContext();
    if (ctx) SOUNDS[name](ctx, readUiStyle());
  } catch {
    // Không phát được tiếng thì Siêu thú hộ mệnh vẫn mở bình thường
  }
}
