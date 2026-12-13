/**
 * Âm thanh giao diện tổng hợp bằng Web Audio API, không cần tệp. Mỗi phong cách một bộ tiếng.
 * Bật/tắt được nhớ trong localStorage (mặc định bật). Tiếng lật sách và trò chơi có công tắc riêng.
 */
import { readUiStyle } from "./uiStylePrefs";

const STORAGE_KEY = "gg_ui_sound";
const listeners = new Set();
let enabled = readSetting();
let context = null;

function readSetting() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export const isUiSoundOn = () => enabled;

export function subscribeUiSound(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Trả về false khi trình duyệt không cho lưu: lựa chọn chỉ giữ đến khi tải lại trang. */
export function setUiSoundOn(on) {
  enabled = Boolean(on);
  let saved = true;
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    saved = false;
  }
  listeners.forEach((listener) => listener());
  return saved;
}

// Trình duyệt chỉ cho phát tiếng sau khi người dùng đã chạm vào trang
export function audioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!enabled || !AudioContext || navigator.userActivation?.hasBeenActive === false) return null;
  context ||= new AudioContext();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

// Âm lượng nổi lên nhanh rồi tắt dần
function envelope(ctx, at, duration, volume) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.012, duration / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  gain.connect(ctx.destination);
  return gain;
}

/** Một nốt; `to` khác `from` thì trượt cao độ. */
export function tone(ctx, { at = 0, from, to = from, duration, type = "sine", volume, lowpass }) {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  let node = oscillator;
  if (lowpass) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass;
    filter.Q.value = 6;
    node = oscillator.connect(filter);
  }
  node.connect(envelope(ctx, start, duration, volume));
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

/** Tiếng ồn lọc dải: tiếng chốt, tiếng gỗ cọ vào nhau. `grain` > 0 làm âm lạo xạo. */
export function noise(ctx, { at = 0, duration, volume, type = "bandpass", from, to = from, q = 1, grain = 0 }) {
  const start = ctx.currentTime + at;
  const length = Math.ceil(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  const step = Math.floor(ctx.sampleRate * grain);
  let level = 1;
  for (let i = 0; i < length; i += 1) {
    if (step && i % step === 0) level = 0.25 + Math.random() * 0.75;
    samples[i] = (Math.random() * 2 - 1) * level;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, start + duration);
  source.connect(filter).connect(envelope(ctx, start, duration, volume));
  source.start(start);
}

/** Các lá giấy trượt lên nhau liên tiếp; tần số đi từ `from` tới `to`. */
function riffle(ctx, { from, to, volume, count = 5, step = 0.042 }) {
  for (let i = 0; i < count; i += 1) {
    const pitch = from + ((to - from) * i) / (count - 1);
    noise(ctx, { at: i * step, duration: 0.075, volume, from: pitch, to: pitch * 1.35, q: 0.9 });
  }
}

const SOUNDS = {
  valorant: {
    hover: (ctx) => tone(ctx, { from: 2100, to: 1700, duration: 0.035, type: "square", volume: 0.012 }),
    click: (ctx) => {
      noise(ctx, { duration: 0.03, volume: 0.09, from: 3200, q: 2 });
      tone(ctx, { from: 760, to: 420, duration: 0.07, type: "square", volume: 0.03 });
    },
    // Chốt cơ khí trượt hai nhịp rồi một đường quét năng lượng đi lên
    open: (ctx) => {
      noise(ctx, { duration: 0.05, volume: 0.22, from: 2600, q: 3 });
      noise(ctx, { at: 0.09, duration: 0.07, volume: 0.18, from: 1500, q: 2 });
      tone(ctx, { at: 0.09, from: 140, to: 70, duration: 0.14, type: "triangle", volume: 0.14 });
      tone(ctx, { at: 0.14, from: 180, to: 2400, duration: 0.36, type: "sawtooth", volume: 0.045, lowpass: 2200 });
      noise(ctx, { at: 0.14, duration: 0.34, volume: 0.05, from: 600, to: 6000, q: 4 });
    },
    close: (ctx) => {
      tone(ctx, { from: 1600, to: 220, duration: 0.24, type: "sawtooth", volume: 0.035, lowpass: 1800 });
      noise(ctx, { at: 0.2, duration: 0.05, volume: 0.2, from: 1800, q: 3 });
    },
    // Khóa từ của balo nhả chốt: hai tiếng tách nhỏ và một nốt báo mở
    unlock: (ctx) => {
      noise(ctx, { duration: 0.025, volume: 0.08, from: 3800, q: 4 });
      noise(ctx, { at: 0.055, duration: 0.035, volume: 0.1, from: 2100, q: 3 });
      tone(ctx, { at: 0.07, from: 620, to: 1240, duration: 0.12, type: "square", volume: 0.018 });
    },
    // Xấp bài: trượt đanh, gập lại thì chốt một tiếng gọn
    fan: (ctx) => riffle(ctx, { from: 2200, to: 4600, volume: 0.1 }),
    fold: (ctx) => {
      riffle(ctx, { from: 3800, to: 1800, volume: 0.08, count: 4, step: 0.034 });
      noise(ctx, { at: 0.17, duration: 0.04, volume: 0.14, from: 1400, q: 2 });
    },
    // Phân loại: hai xung đi lên là "đã biết", một cú trượt xuống đanh là "đang học"
    known: (ctx) => {
      noise(ctx, { duration: 0.035, volume: 0.12, from: 4200, q: 3 });
      tone(ctx, { from: 880, duration: 0.07, type: "square", volume: 0.035 });
      tone(ctx, { at: 0.075, from: 1320, to: 1760, duration: 0.12, type: "square", volume: 0.035 });
    },
    learning: (ctx) => {
      noise(ctx, { duration: 0.05, volume: 0.16, from: 1100, q: 2 });
      tone(ctx, { from: 330, to: 147, duration: 0.2, type: "sawtooth", volume: 0.05, lowpass: 1400 });
    },
    complete: (ctx) => {
      [440, 554, 659, 880].forEach((pitch, index) =>
        tone(ctx, { at: index * 0.09, from: pitch, duration: 0.14, type: "square", volume: 0.035 })
      );
      tone(ctx, { at: 0.36, from: 880, to: 1760, duration: 0.45, type: "sawtooth", volume: 0.03, lowpass: 3200 });
      noise(ctx, { at: 0.36, duration: 0.3, volume: 0.06, from: 1200, to: 7000, q: 4 });
    },
  },
  fantasy: {
    hover: (ctx) => tone(ctx, { from: 1320, duration: 0.09, volume: 0.016 }),
    click: (ctx) => {
      noise(ctx, { duration: 0.05, volume: 0.12, type: "lowpass", from: 900 });
      tone(ctx, { from: 660, duration: 0.11, type: "triangle", volume: 0.045 });
    },
    // Ngăn gỗ cổ kéo ra, tiếng kẽo kẹt nhẹ, rồi chuông pha lê
    open: (ctx) => {
      noise(ctx, { duration: 0.4, volume: 0.2, type: "lowpass", from: 380, to: 900, grain: 0.012 });
      tone(ctx, { from: 92, to: 138, duration: 0.3, type: "sawtooth", volume: 0.035, lowpass: 600 });
      [1568, 2093, 2637].forEach((pitch, index) =>
        tone(ctx, { at: 0.24 + index * 0.08, from: pitch, duration: 0.7, volume: 0.035 })
      );
    },
    close: (ctx) => {
      noise(ctx, { duration: 0.28, volume: 0.16, type: "lowpass", from: 800, to: 320, grain: 0.012 });
      noise(ctx, { at: 0.26, duration: 0.09, volume: 0.22, type: "lowpass", from: 420 });
    },
    // Khóa đồng bật, dây da cọ nhẹ rồi một tiếng chuông nhỏ
    unlock: (ctx) => {
      noise(ctx, { duration: 0.04, volume: 0.11, from: 2400, q: 5 });
      noise(ctx, { at: 0.05, duration: 0.16, volume: 0.09, type: "lowpass", from: 700, to: 1200, grain: 0.01 });
      tone(ctx, { at: 0.1, from: 1760, duration: 0.3, volume: 0.022 });
    },
    // Giấy dày, trầm hơn
    fan: (ctx) => riffle(ctx, { from: 1100, to: 2300, volume: 0.13 }),
    fold: (ctx) => {
      riffle(ctx, { from: 1900, to: 900, volume: 0.1, count: 4, step: 0.036 });
      noise(ctx, { at: 0.18, duration: 0.07, volume: 0.16, type: "lowpass", from: 420 });
    },
    // Chuông pha lê khi đã thuộc; lật lại trang sách phép khi cần luyện tiếp
    known: (ctx) => {
      [1568, 2093, 2637].forEach((pitch, index) =>
        tone(ctx, { at: index * 0.055, from: pitch, duration: 0.45, volume: 0.035 })
      );
    },
    learning: (ctx) => {
      riffle(ctx, { from: 1700, to: 800, volume: 0.12, count: 4, step: 0.038 });
      tone(ctx, { at: 0.06, from: 294, to: 247, duration: 0.28, type: "triangle", volume: 0.06 });
    },
    complete: (ctx) => {
      riffle(ctx, { from: 900, to: 2600, volume: 0.1 });
      [1047, 1319, 1568, 2093, 2637].forEach((pitch, index) =>
        tone(ctx, { at: 0.18 + index * 0.1, from: pitch, duration: 0.8, volume: 0.03 })
      );
    },
  },
};

/** name: "hover" | "click" | "unlock" | "open" | "close" | "fan" | "fold" | "known" | "learning" | "complete" */
export function playUiSound(name) {
  try {
    const ctx = audioContext();
    if (ctx) SOUNDS[readUiStyle()][name](ctx);
  } catch {
    // Không phát được tiếng thì giao diện vẫn hoạt động bình thường
  }
}
