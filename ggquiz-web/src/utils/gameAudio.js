// Hiệu ứng âm thanh của trò chơi, tổng hợp bằng Web Audio API (không cần tệp âm thanh).
import { sfxOutput } from "./soundSettings";

const MUTE_KEY = "gg_game_muted";
let context = null;
let muted = false;
try {
  muted = localStorage.getItem(MUTE_KEY) === "1";
} catch {
  // Trình duyệt chặn lưu trữ: cứ để mặc định là có tiếng
}

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch (error) {
    console.warn("Không lưu được cài đặt âm thanh:", error);
  }
}

/** Gọi trong một cú bấm của người dùng thì trình duyệt mới cho phát tiếng. */
export function unlockAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  context ||= new Context();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

/** Đóng hẳn khi rời trò chơi; lần `unlockAudio()` sau mở ngữ cảnh mới. */
export function closeAudio() {
  context?.close().catch(() => {});
  context = null;
}

function envelope(audio, gain, delay, duration) {
  const node = audio.createGain();
  const start = audio.currentTime + delay;
  node.gain.setValueAtTime(gain, start);
  node.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  node.connect(sfxOutput(audio));
  return { node, start };
}

function tone(audio, { freq, to, type = "square", duration = 0.15, gain = 0.1, delay = 0 }) {
  const { node, start } = envelope(audio, gain, delay, duration);
  const osc = audio.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + duration);
  osc.connect(node);
  osc.start(start);
  osc.stop(start + duration);
}

function noise(audio, { duration = 0.4, gain = 0.25, from = 1800, to = 120, delay = 0 }) {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const { node, start } = envelope(audio, gain, delay, duration);
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + duration);
  source.connect(filter);
  filter.connect(node);
  source.start(start);
}

const arpeggio = (audio, notes, step, options) =>
  notes.forEach((freq, i) => tone(audio, { ...options, freq, delay: i * step }));

const EFFECTS = {
  explosion: (a) => {
    noise(a, { duration: 0.45, gain: 0.22 });
    tone(a, { freq: 130, to: 40, type: "sine", duration: 0.4, gain: 0.22 });
  },
  start: (a) => arpeggio(a, [330, 495, 660], 0.08, { duration: 0.1, gain: 0.06 }),
  win: (a) => arpeggio(a, [523, 659, 784, 1047, 1319], 0.11, { duration: 0.2, gain: 0.07 }),
  lose: (a) => arpeggio(a, [392, 330, 262, 196], 0.16, { type: "sawtooth", duration: 0.24, gain: 0.07 }),
  // Chiến Cơ Huyền Thoại
  "shoot-orb": (a) => tone(a, { freq: 880, to: 1500, type: "sine", duration: 0.14, gain: 0.08 }),
  "shoot-slug": (a) => {
    for (let i = 0; i < 4; i += 1) noise(a, { duration: 0.05, gain: 0.07, from: 3200, to: 500, delay: i * 0.07 });
  },
  "shoot-bamboo": (a) => tone(a, { freq: 420, to: 160, type: "triangle", duration: 0.12, gain: 0.1 }),
  "shoot-laser": (a) => tone(a, { freq: 1900, to: 320, type: "sawtooth", duration: 0.14, gain: 0.045 }),
  bamboo: (a) => {
    tone(a, { freq: 640, to: 380, type: "triangle", duration: 0.07, gain: 0.13 });
    tone(a, { freq: 940, to: 600, type: "triangle", duration: 0.05, gain: 0.06, delay: 0.03 });
  },
  bun: (a) => {
    noise(a, { duration: 0.2, gain: 0.16, from: 900, to: 90 });
    arpeggio(a, [300, 450, 600], 0.035, { type: "sine", duration: 0.09, gain: 0.12 });
  },
  lock: (a) => arpeggio(a, [990, 990, 1320], 0.14, { duration: 0.07, gain: 0.05 }),
  missile: (a) => {
    noise(a, { duration: 0.3, gain: 0.2, from: 2400, to: 100 });
    tone(a, { freq: 90, to: 35, type: "sine", duration: 0.28, gain: 0.2 });
  },
  comet: (a) => {
    noise(a, { duration: 0.8, gain: 0.12, from: 500, to: 3800 });
    tone(a, { freq: 180, to: 900, type: "triangle", duration: 0.75, gain: 0.12 });
  },
  leap: (a) => tone(a, { freq: 200, to: 720, type: "triangle", duration: 0.45, gain: 0.14 }),
  charge: (a) => tone(a, { freq: 120, to: 1400, type: "sawtooth", duration: 0.5, gain: 0.05 }),
  beam: (a) => {
    noise(a, { duration: 0.8, gain: 0.24, from: 4200, to: 160 });
    tone(a, { freq: 70, to: 45, type: "sawtooth", duration: 0.8, gain: 0.18 });
    tone(a, { freq: 140, to: 95, type: "square", duration: 0.75, gain: 0.06 });
  },
  alarm: (a) => {
    for (let i = 0; i < 3; i += 1) tone(a, { freq: 520, to: 300, type: "square", duration: 0.34, gain: 0.08, delay: i * 0.4 });
  },
  bossdown: (a) => {
    noise(a, { duration: 1.1, gain: 0.3, from: 2600, to: 60 });
    tone(a, { freq: 110, to: 28, type: "sine", duration: 1.2, gain: 0.3 });
    arpeggio(a, [523, 784, 1047], 0.12, { type: "triangle", duration: 0.25, gain: 0.08 });
  },
  breach: (a) => {
    noise(a, { duration: 0.35, gain: 0.2, from: 600, to: 60 });
    tone(a, { freq: 160, to: 40, type: "sine", duration: 0.4, gain: 0.28 });
  },
  reflect: (a) => tone(a, { freq: 1300, to: 2400, type: "triangle", duration: 0.12, gain: 0.09 }),
  ready: (a) => arpeggio(a, [784, 1175], 0.08, { type: "triangle", duration: 0.14, gain: 0.1 }),
  pickup: (a) => arpeggio(a, [988, 1319, 1976], 0.05, { type: "sine", duration: 0.1, gain: 0.09 }),
  heal: (a) => arpeggio(a, [392, 523, 659, 784], 0.07, { type: "sine", duration: 0.2, gain: 0.1 }),
  freeze: (a) => {
    noise(a, { duration: 0.6, gain: 0.1, from: 7000, to: 2500 });
    arpeggio(a, [2093, 1568, 1175], 0.08, { type: "sine", duration: 0.25, gain: 0.07 });
  },
  boost: (a) => arpeggio(a, [220, 330, 440, 660, 880], 0.045, { type: "sawtooth", duration: 0.12, gain: 0.05 }),
  wave: (a) => arpeggio(a, [440, 660], 0.12, { type: "square", duration: 0.14, gain: 0.05 }),
};

export function playSound(name) {
  if (muted) return;
  try {
    const audio = unlockAudio();
    if (audio) EFFECTS[name]?.(audio);
  } catch (error) {
    console.warn("Không phát được hiệu ứng:", error);
  }
}
