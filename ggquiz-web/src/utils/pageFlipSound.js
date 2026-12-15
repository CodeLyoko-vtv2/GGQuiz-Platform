import { sfxOutput } from "./soundSettings";
/**
 * Tiếng lật giấy tổng hợp bằng Web Audio, không cần tệp âm thanh.
 * Bật/tắt được nhớ trong localStorage (mặc định bật).
 */
const STORAGE_KEY = "gg_page_flip_sound";

function readSetting() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

let enabled = readSetting();
let context = null;

export const isPageFlipSoundOn = () => enabled;

export function setPageFlipSoundOn(on) {
  enabled = Boolean(on);
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Trình duyệt chặn lưu thì lựa chọn chỉ giữ đến khi tải lại trang
  }
  if (enabled) openDevice();
}

// Tiếng ồn trắng nhào thành tiếng giấy: nổi lên nhanh, lạo xạo từng hạt, rồi "tạch" khi trang đáp xuống
function rustleBuffer(ctx, seconds) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  const grain = Math.floor(ctx.sampleRate * 0.008);
  let level = 0.5;
  for (let i = 0; i < length; i += 1) {
    if (i % grain === 0) level = 0.2 + Math.random() * 0.8;
    const t = i / length;
    const swell = Math.min(1, t / 0.18) * (1 - t) ** 1.6;
    const landing = Math.exp(-(((t - 0.76) / 0.045) ** 2)) * 0.4;
    samples[i] = (Math.random() * 2 - 1) * (swell * level + landing);
  }
  return buffer;
}

function audioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!enabled || !AudioContext) return null;
  context ||= new AudioContext();
  if (context.state === "suspended") context.resume().catch(() => {});
  return context;
}

// Mở thiết bị âm thanh có máy mất cả giây: làm trước để lượt lật đầu không bị khựng
function openDevice() {
  try {
    const ctx = audioContext();
    if (!ctx) return;
    const silence = ctx.createBufferSource();
    silence.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    silence.connect(ctx.destination);
    silence.start();
  } catch {
    // Không mở được thì lúc lật thử lại
  }
}

/** Gọi khi mở trình đọc. Trả về hàm gỡ bộ nghe. */
export function preparePageFlipSound() {
  // Trình duyệt chỉ cho phát tiếng sau khi người dùng đã chạm vào trang
  if (navigator.userActivation?.hasBeenActive) {
    const timer = setTimeout(openDevice, 200);
    return () => clearTimeout(timer);
  }
  const events = ["pointerdown", "keydown"];
  const open = () => {
    events.forEach((name) => window.removeEventListener(name, open, true));
    openDevice();
  };
  events.forEach((name) => window.addEventListener(name, open, true));
  return () => events.forEach((name) => window.removeEventListener(name, open, true));
}

/** `gain`: 0.35 khi lật trang trong trình đọc; nhỏ hơn cho tiếng sột soạt lúc rê chuột qua sách. */
export function playPageFlip({ gain = 0.35, length = 1 } = {}) {
  try {
    const ctx = audioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Mỗi lần lệch đi một chút để không nghe như phát lại
    const duration = (0.42 + Math.random() * 0.1) * length;
    const source = ctx.createBufferSource();
    source.buffer = rustleBuffer(ctx, duration);

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 500;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.Q.value = 0.7;
    bandpass.frequency.setValueAtTime(1800, now);
    bandpass.frequency.exponentialRampToValueAtTime(4800 + Math.random() * 1200, now + duration * 0.4);
    bandpass.frequency.exponentialRampToValueAtTime(1500, now + duration);

    const volume = ctx.createGain();
    volume.gain.value = gain;

    source.connect(highpass).connect(bandpass).connect(volume).connect(sfxOutput(ctx));
    source.start(now);
  } catch {
    // Không phát được tiếng thì thôi, sách vẫn lật bình thường
  }
}
