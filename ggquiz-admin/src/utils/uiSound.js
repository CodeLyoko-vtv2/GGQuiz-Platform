/**
 * Âm thanh tương tác của trang quản trị: tổng hợp bằng Web Audio, đổi âm sắc theo phong cách
 * (Valorant: tiếng bíp điện tử; Fantasy: tiếng chuông pha lê). Bật / tắt lưu ở `admin_ui_sound`.
 * Trang quản trị không có nhạc nền hay giọng Siêu thú nên chỉ có một kênh hiệu ứng.
 */
const KEY = "admin_ui_sound";
const listeners = new Set();

const readOn = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};

let on = readOn();
let ctx = null;
let lastHover = 0;

export const isUiSoundOn = () => on;

export function subscribeUiSound(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Trả về false khi trình duyệt không cho lưu (lựa chọn chỉ giữ tới khi tải lại trang). */
export function setUiSoundOn(next) {
  on = Boolean(next);
  listeners.forEach((listener) => listener());
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
    return true;
  } catch {
    return false;
  }
}

function audio() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  ctx ||= new Ctor();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function tone(context, { at = 0, from, to = from, duration, type = "sine", volume }) {
  const start = context.currentTime + at;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

const SOUNDS = {
  valorant: {
    hover: [{ from: 1800, to: 2100, duration: 0.03, type: "square", volume: 0.012 }],
    click: [
      { from: 900, to: 620, duration: 0.05, type: "square", volume: 0.03 },
      { at: 0.03, from: 1500, to: 1500, duration: 0.03, type: "triangle", volume: 0.02 },
    ],
    toggle: [
      { from: 520, to: 980, duration: 0.08, type: "sawtooth", volume: 0.025 },
      { at: 0.06, from: 1400, to: 1600, duration: 0.05, type: "square", volume: 0.018 },
    ],
    success: [
      { from: 660, duration: 0.07, type: "square", volume: 0.025 },
      { at: 0.07, from: 990, duration: 0.1, type: "square", volume: 0.025 },
    ],
  },
  fantasy: {
    hover: [{ from: 1568, to: 1568, duration: 0.08, volume: 0.012 }],
    click: [
      { from: 1046, to: 1046, duration: 0.14, type: "triangle", volume: 0.035 },
      { at: 0.02, from: 2093, to: 2093, duration: 0.18, volume: 0.012 },
    ],
    toggle: [
      { from: 784, duration: 0.12, type: "triangle", volume: 0.03 },
      { at: 0.08, from: 1175, duration: 0.18, type: "triangle", volume: 0.03 },
    ],
    success: [
      { from: 1046, duration: 0.12, type: "triangle", volume: 0.03 },
      { at: 0.09, from: 1318, duration: 0.12, type: "triangle", volume: 0.03 },
      { at: 0.18, from: 1568, duration: 0.22, type: "triangle", volume: 0.03 },
    ],
  },
};

/** Phát một tiếng theo phong cách đang gắn trên <html data-style>; im lặng khi đã tắt. */
export function playUiSound(name, { force = false } = {}) {
  if (!on && !force) return;
  if (name === "hover") {
    // Rê chuột qua cả một bảng không thành một tràng tiếng
    const now = performance.now();
    if (now - lastHover < 70) return;
    lastHover = now;
  }
  const context = audio();
  if (!context) return;
  const style = SOUNDS[document.documentElement.dataset.style] || SOUNDS.valorant;
  (style[name] || style.click).forEach((step) => tone(context, step));
}
