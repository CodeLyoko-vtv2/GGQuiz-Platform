// Khối âm thanh cơ bản (Web Audio) dùng chung cho tiếng động của các trò chơi.
import { isMuted, unlockAudio } from "../../utils/gameAudio";
import { isUiSoundOn } from "../../utils/uiSound";
import { sfxOutput } from "../../utils/soundSettings";

function envelope(ctx, at, duration, volume) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.012, duration / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  gain.connect(sfxOutput(ctx));
  return gain;
}

export function tone(ctx, { at = 0, from, to = from, duration, type = "sine", volume }) {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  oscillator.connect(envelope(ctx, start, duration, volume));
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export function noise(ctx, { at = 0, duration, volume, type = "bandpass", from, to = from, q = 1 }) {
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
  source.connect(filter).connect(envelope(ctx, start, duration, volume));
  source.start(start);
}

export const notes = (ctx, list, step, options) =>
  list.forEach((from, index) => tone(ctx, { ...options, from, at: (options.at || 0) + index * step }));

/** Trả về hàm phát `effects[name](ctx, at)`; theo công tắc âm thanh chung và nút tắt của trò chơi. */
export function soundPlayer(effects) {
  return (name, at = 0) => {
    if (!isUiSoundOn() || isMuted()) return;
    try {
      const ctx = unlockAudio();
      if (ctx) effects[name]?.(ctx, at);
    } catch (error) {
      console.warn("Không phát được hiệu ứng:", error);
    }
  };
}
