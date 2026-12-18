// Tiếng động của "Javalorant", tổng hợp bằng Web Audio; `pan` -1 (trái) … 1 (phải).
import { isMuted, unlockAudio } from "../../../utils/gameAudio";
import { isUiSoundOn } from "../../../utils/uiSound";
import { sfxOutput } from "../../../utils/soundSettings";

function output(ctx, pan) {
  if (!pan || !ctx.createStereoPanner) return sfxOutput(ctx);
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  panner.connect(sfxOutput(ctx));
  return panner;
}

function envelope(ctx, out, at, duration, volume) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.01, duration / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  gain.connect(out);
  return gain;
}

function tone({ ctx, out }, { at = 0, from, to = from, duration, type = "sine", volume }) {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  oscillator.connect(envelope(ctx, out, start, duration, volume));
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function noise({ ctx, out }, { at = 0, duration, volume, type = "bandpass", from, to = from, q = 1 }) {
  const start = ctx.currentTime + at;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, start + duration);
  source.connect(filter).connect(envelope(ctx, out, start, duration, volume));
  source.start(start);
}

const notes = (voice, list, step, options) =>
  list.forEach((from, index) => tone(voice, { ...options, from, at: (options.at || 0) + index * step }));

const EFFECTS = {
  // Ba bước chân giày lính: cú nện trầm kèm tiếng sạn
  steps: (v) => {
    for (let i = 0; i < 3; i += 1) {
      const at = i * 0.27;
      tone(v, { at, from: 120, to: 48, duration: 0.11, volume: 0.22 + i * 0.05 });
      noise(v, { at: at + 0.01, duration: 0.07, volume: 0.07 + i * 0.02, type: "lowpass", from: 1400, to: 300 });
    }
  },
  rifle: (v) => {
    for (let i = 0; i < 3; i += 1) {
      const at = i * 0.085;
      noise(v, { at, duration: 0.09, volume: 0.22, type: "lowpass", from: 5200, to: 420 });
      tone(v, { at, from: 190, to: 60, duration: 0.08, type: "square", volume: 0.07 });
    }
  },
  dry: (v) => noise(v, { duration: 0.035, volume: 0.14, from: 2400, q: 4 }),
  reload: (v) => {
    noise(v, { duration: 0.05, volume: 0.18, from: 1700, q: 3 });
    noise(v, { at: 0.32, duration: 0.14, volume: 0.1, from: 500, to: 1300, q: 2 });
    noise(v, { at: 0.66, duration: 0.05, volume: 0.2, from: 2600, q: 5 });
  },
  // Lên cò: hai tiếng kim loại sắc gọn
  rack: (v) => {
    noise(v, { duration: 0.04, volume: 0.24, from: 3400, q: 6 });
    tone(v, { from: 1900, to: 900, duration: 0.05, type: "square", volume: 0.04 });
    noise(v, { at: 0.11, duration: 0.05, volume: 0.22, from: 2100, q: 5 });
  },
  sonar: (v) => {
    notes(v, [880, 880], 0.45, { to: 620, duration: 0.6, volume: 0.12 });
    noise(v, { duration: 0.9, volume: 0.05, from: 500, to: 5000, q: 6 });
  },
  flash: (v) => {
    noise(v, { duration: 0.5, volume: 0.35, type: "lowpass", from: 7000, to: 200 });
    tone(v, { at: 0.05, from: 3900, to: 3600, duration: 1.4, volume: 0.035 });
  },
  shield: (v) => {
    tone(v, { from: 180, to: 720, duration: 0.35, type: "triangle", volume: 0.14 });
    notes(v, [1320, 1760], 0.08, { at: 0.2, duration: 0.3, volume: 0.05 });
  },
  storm: (v) => {
    noise(v, { duration: 0.6, volume: 0.16, from: 400, to: 4600, q: 2 });
    tone(v, { from: 160, to: 1400, duration: 0.55, type: "sawtooth", volume: 0.05 });
  },
  card: (v) => noise(v, { duration: 0.09, volume: 0.12, from: 2400, to: 4800, q: 0.9 }),
  fan: (v) => {
    for (let i = 0; i < 6; i += 1) noise(v, { at: i * 0.04, duration: 0.07, volume: 0.1, from: 1800 + i * 450, q: 0.9 });
  },
  lock: (v) => tone(v, { from: 990, duration: 0.05, type: "square", volume: 0.03 }),
  wrong: (v) => notes(v, [190, 140], 0.07, { duration: 0.2, type: "sawtooth", volume: 0.07 }),
  hurt: (v) => {
    noise(v, { duration: 0.3, volume: 0.22, type: "lowpass", from: 900, to: 80 });
    tone(v, { from: 150, to: 45, duration: 0.35, volume: 0.26 });
  },
  jump: (v) => noise(v, { duration: 0.14, volume: 0.07, from: 500, to: 1500, q: 1 }),
  land: (v) => {
    tone(v, { from: 110, to: 40, duration: 0.16, volume: 0.28 });
    noise(v, { duration: 0.1, volume: 0.09, type: "lowpass", from: 700, to: 150 });
  },
  kill1: (v) => notes(v, [660, 990], 0.07, { duration: 0.14, type: "triangle", volume: 0.12 }),
  kill2: (v) => notes(v, [740, 1110], 0.07, { duration: 0.16, type: "triangle", volume: 0.13 }),
  kill3: (v) => notes(v, [830, 1245, 1660], 0.065, { duration: 0.18, type: "triangle", volume: 0.12 }),
  kill4: (v) => notes(v, [932, 1397, 1865], 0.065, { duration: 0.2, type: "triangle", volume: 0.13 }),
  ace: (v) => {
    notes(v, [523, 659, 784, 1047, 1319], 0.09, { duration: 0.35, type: "square", volume: 0.05 });
    notes(v, [1047, 1319, 1568], 0, { at: 0.5, duration: 1.1, type: "triangle", volume: 0.07 });
    noise(v, { at: 0.5, duration: 0.7, volume: 0.07, from: 1500, to: 8000, q: 3 });
  },
  win: (v) => notes(v, [523, 659, 784, 1047], 0.11, { duration: 0.3, type: "square", volume: 0.05 }),
  lose: (v) => notes(v, [392, 330, 262, 196], 0.16, { duration: 0.26, type: "sawtooth", volume: 0.06 }),
};

export function playListenSound(name, pan = 0) {
  if (!isUiSoundOn() || isMuted()) return;
  try {
    const ctx = unlockAudio();
    if (ctx) EFFECTS[name]?.({ ctx, out: output(ctx, pan) });
  } catch (error) {
    console.warn("Không phát được hiệu ứng:", error);
  }
}
