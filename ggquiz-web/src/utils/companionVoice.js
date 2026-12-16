// Giọng nói riêng của từng Siêu thú hộ mệnh. Nguồn tiếng là speakText (giọng đọc máy chủ, dự phòng Web Speech);
// mỗi loài có cao độ, tốc độ và âm sắc riêng (Web Audio: vang kim loại cho cơ giáp, tiếng vọng cho dơi...).
// Có nhiều loài hơn số giọng gốc nên nét riêng đến từ thông số chứ không từ việc có đủ giọng.
// Công tắc riêng (`gg_companion_voice`, mặc định bật) và chỉ phát khi tiếng hiệu ứng (gg_ui_sound) đang bật.
import { speakText, stopSpeaking } from "./speech";
import { sfxOutput, soundSettings } from "./soundSettings";
import { unlockAudio } from "./gameAudio";

const STORAGE_KEY = "gg_companion_voice";
const listeners = new Set();

/**
 * `rate`: tốc độ (giọng máy chủ phát nhanh hơn thì cũng cao giọng hơn, preservesPitch = false);
 * `pitch`: cao độ của giọng Web Speech; `voice`: chọn giọng thứ mấy trong các giọng cùng ngôn ngữ;
 * `timbre`: chuỗi xử lý Web Audio (xem TIMBRES).
 */
export const VOICE_PROFILES = {
  "huyet-doi": { rate: 1.12, pitch: 1.45, voice: 0, timbre: "ghost" },
  "thanh-giap": { rate: 1.04, pitch: 1.1, voice: 1, timbre: "robot" },
  "ca-map": { rate: 0.94, pitch: 0.85, voice: 2, timbre: "deep" },
  "bo-tot": { rate: 0.9, pitch: 0.7, voice: 3, timbre: "deep" },
  "dai-bang": { rate: 1.08, pitch: 1.25, voice: 4, timbre: "bright" },
  "su-tu": { rate: 0.96, pitch: 0.8, voice: 5, timbre: "robot" },
  "cop-trang": { rate: 1, pitch: 1.05, voice: 6, timbre: "bright" },
  "ba-tuoc": { rate: 0.88, pitch: 0.65, voice: 7, timbre: "ghost" },
};
const GATTAI_PROFILE = { rate: 0.92, pitch: 0.75, timbre: "mega" };

/** Giọng của một Siêu thú; Gattai mượn giọng loài ở vị trí Đầu, trầm và vang hơn. */
export function voiceOf(companion) {
  if (companion?.species === "fusion") {
    const head = VOICE_PROFILES[companion.fusedFrom?.[0]] || VOICE_PROFILES["thanh-giap"];
    return { ...GATTAI_PROFILE, voice: head.voice };
  }
  return VOICE_PROFILES[companion?.species] || VOICE_PROFILES["huyet-doi"];
}

function readOn() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}
let enabled = readOn();

export const isCompanionVoiceOn = () => enabled;
export function setCompanionVoiceOn(on) {
  enabled = Boolean(on);
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Chỉ giữ tới khi tải lại trang
  }
  if (!enabled) stopSpeaking();
  listeners.forEach((listener) => listener(enabled));
}
export function subscribeCompanionVoice(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/* ---------- Âm sắc ---------- */

function ringMod(ctx, input, { frequency, depth }) {
  const carrier = ctx.createOscillator();
  carrier.frequency.value = frequency;
  const ring = ctx.createGain();
  ring.gain.value = 0;
  const amount = ctx.createGain();
  amount.gain.value = depth;
  carrier.connect(amount).connect(ring.gain);
  input.connect(ring);
  carrier.start();
  return { node: ring, stop: () => carrier.stop() };
}

function echo(ctx, input, { time, feedback }) {
  const delay = ctx.createDelay(1);
  delay.delayTime.value = time;
  const loop = ctx.createGain();
  loop.gain.value = feedback;
  input.connect(delay);
  delay.connect(loop).connect(delay);
  return delay;
}

function shelf(ctx, input, type, frequency, gain) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.gain.value = gain;
  input.connect(filter);
  return filter;
}

/** Mỗi âm sắc nhận nguồn, trả về { outputs, stop }: các nhánh cùng đổ vào sfxOutput. */
const TIMBRES = {
  robot: (ctx, source) => {
    const ring = ringMod(ctx, source, { frequency: 32, depth: 1 });
    return { outputs: [source, ring.node], stop: ring.stop };
  },
  deep: (ctx, source) => ({ outputs: [shelf(ctx, source, "lowshelf", 220, 7)] }),
  bright: (ctx, source) => ({ outputs: [shelf(ctx, source, "highshelf", 2800, 5)] }),
  ghost: (ctx, source) => {
    const high = shelf(ctx, source, "highpass", 180, 0);
    return { outputs: [high, echo(ctx, high, { time: 0.11, feedback: 0.32 })] };
  },
  mega: (ctx, source) => {
    const low = shelf(ctx, source, "lowshelf", 180, 8);
    const ring = ringMod(ctx, low, { frequency: 24, depth: 0.6 });
    return { outputs: [low, ring.node, echo(ctx, low, { time: 0.07, feedback: 0.25 })], stop: ring.stop };
  },
};

const routeThrough = (timbre) => (audio) => {
  // Phát nhanh hơn thì cao giọng hơn: nét riêng ngay cả khi Web Audio chưa mở
  audio.preservesPitch = false;
  const ctx = unlockAudio();
  const build = TIMBRES[timbre];
  if (!build || ctx?.state !== "running") return undefined;
  const source = ctx.createMediaElementSource(audio);
  const { outputs, stop } = build(ctx, source);
  const out = sfxOutput(ctx);
  const gains = outputs.map((node) => {
    const gain = ctx.createGain();
    gain.gain.value = 1 / Math.sqrt(outputs.length);
    node.connect(gain).connect(out);
    return gain;
  });
  return () => {
    stop?.();
    source.disconnect();
    gains.forEach((gain) => gain.disconnect());
  };
};

/** Xóa định dạng markdown, biểu tượng thừa trước khi đọc. */
export const speakable = (text) =>
  String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_#>`~|]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Siêu thú đọc một câu bằng giọng riêng. Không đọc khi tắt giọng nói, tắt tiếng hiệu ứng, hoặc trang đang ẩn.
 * Trả về Promise<boolean> (đã đọc hay chưa).
 */
export async function speakAsCompanion(text, companion, { lang = "auto", force = false } = {}) {
  const value = speakable(text).slice(0, 600);
  if (!value || (!force && (!enabled || !soundSettings().sfxOn || document.hidden))) return false;
  const profile = voiceOf(companion);
  return speakText(value, {
    lang,
    rate: profile.rate,
    pitch: profile.pitch,
    voiceIndex: profile.voice,
    route: routeThrough(profile.timbre),
  });
}

export { stopSpeaking as stopCompanionVoice };
