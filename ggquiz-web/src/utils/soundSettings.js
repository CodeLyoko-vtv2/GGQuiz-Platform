/**
 * Cài đặt âm thanh lưu trong localStorage: hiệu ứng (bật/tắt, âm lượng) và nhạc nền (bật/tắt, âm lượng).
 * Mọi âm thanh Web Audio nối vào `sfxOutput(ctx)` thay cho `ctx.destination`.
 */
const listeners = new Set();

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const volumeOf = (key, fallback) => {
  const value = Number(read(key, fallback));
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : fallback;
};

const KEYS = { sfxOn: "gg_ui_sound", sfxVolume: "gg_ui_sound_volume", bgmOn: "gg_bgm", bgmVolume: "gg_bgm_volume" };

let settings = {
  sfxOn: read(KEYS.sfxOn, "on") !== "off",
  sfxVolume: volumeOf(KEYS.sfxVolume, 100),
  bgmOn: read(KEYS.bgmOn, "on") !== "off",
  bgmVolume: volumeOf(KEYS.bgmVolume, 35),
};

export const soundSettings = () => settings;

export function subscribeSound(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Trả về false khi trình duyệt không cho lưu: lựa chọn chỉ giữ đến khi tải lại trang. */
export function setSoundSetting(name, value) {
  settings = { ...settings, [name]: value };
  let saved = true;
  try {
    localStorage.setItem(KEYS[name], typeof value === "boolean" ? (value ? "on" : "off") : String(value));
  } catch {
    saved = false;
  }
  listeners.forEach((listener) => listener());
  return saved;
}

const outputs = new Map();
const sfxGain = () => (settings.sfxOn ? settings.sfxVolume / 100 : 0);

// Hiệu ứng tổng hợp có biên độ gốc rất nhỏ (phần lớn 0.03–0.2) nên được khuếch đại rồi qua bộ nén
// để đỉnh tiếng ở mức 100% đạt khoảng 0.9–1.0 mà không vỡ; nhạc nền tối đa chỉ 0.3 (utils/bgm).
const SFX_BOOST = 9;
const LIMITER = { threshold: -8, knee: 6, ratio: 20, attack: 0.002, release: 0.12 };

function createOutput(ctx) {
  const input = ctx.createGain();
  input.gain.value = SFX_BOOST;
  const limiter = ctx.createDynamicsCompressor();
  for (const [name, value] of Object.entries(LIMITER)) limiter[name].value = value;
  // Âm lượng đặt sau bộ nén để thanh trượt giảm đều mọi tiếng
  const volume = ctx.createGain();
  volume.gain.value = sfxGain();
  input.connect(limiter);
  limiter.connect(volume);
  volume.connect(ctx.destination);
  return { input, volume };
}

/** Đầu ra chung cho hiệu ứng của một AudioContext: nối mọi nguồn vào đây thay cho `ctx.destination`. */
export function sfxOutput(ctx) {
  let output = outputs.get(ctx);
  if (!output) {
    output = createOutput(ctx);
    outputs.set(ctx, output);
  }
  return output.input;
}

subscribeSound(() => {
  for (const [ctx, { volume }] of outputs) {
    if (ctx.state === "closed") outputs.delete(ctx);
    else volume.gain.value = sfxGain();
  }
});
