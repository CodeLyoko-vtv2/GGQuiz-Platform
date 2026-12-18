import { speechLocale } from "../data/languages";
import { t } from "../i18n";
import { duckBgm } from "./bgm";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
// Google TTS chỉ nhận đoạn ngắn nên văn bản dài được đọc nối tiếp từng đoạn
const SPEECH_CHUNK_CHARS = 200;

let currentAudio = null;
// Mỗi lần dừng thì tăng lên, để lượt đọc cũ biết là mình đã bị hủy
let session = 0;
let finishCurrent = null;
let currentRequests = null;

function loadVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function isSpeechSupported() {
  return typeof window !== "undefined" && (Boolean(window.Audio) || "speechSynthesis" in window);
}

export function detectSpeechLang(text) {
  const value = String(text || "").trim();
  if (!value) return "auto";
  if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(value)) {
    return "vi";
  }
  return "auto";
}

/** Cắt ở cuối câu, cuối vế rồi tới khoảng trắng; chữ viết liền thì cắt cứng. */
export function splitForSpeech(text, size = SPEECH_CHUNK_CHARS) {
  const patterns = [/[.!?…]\s|[。！？]/g, /[,;:]\s|[，、；：]/g, /\s/g];
  const chunks = [];
  let rest = String(text || "").replace(/\s+/g, " ").trim();

  while (rest.length > size) {
    const head = rest.slice(0, size);
    let cut = 0;
    for (const pattern of patterns) {
      for (const match of head.matchAll(pattern)) cut = match.index + match[0].length;
      if (cut > size / 3) break;
    }
    if (!cut) cut = size;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  chunks.push(rest);

  // Trong văn bản dài, đoạn chỉ có ký hiệu không đọc được; chữ ngắn (vd "%") vẫn đọc như thường
  return chunks.length > 1
    ? chunks.filter((chunk) => /[\p{L}\p{N}]/u.test(chunk))
    : chunks.filter(Boolean);
}

export function stopSpeaking() {
  session += 1;
  currentRequests?.abort();
  currentRequests = null;

  if (currentAudio) {
    // Gỡ handler trước: gán src rỗng sẽ phát sự kiện error
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }

  // Kết thúc promise đang chờ để nút phát âm trở lại bình thường
  finishCurrent?.();
  finishCurrent = null;

  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

async function fetchSpeech(text, lang, signal) {
  const params = new URLSearchParams({ text, lang: lang || "auto" });

  const response = await fetch(`${API_BASE}/tts?${params.toString()}`, { signal });
  if (!response.ok) {
    let message = t("Không tạo được âm thanh");
    try {
      const data = await response.json();
      message = data.message || message;
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }

  return response.blob();
}

// Âm thanh tải trước (trò chơi nghe cần phát ngay và phát lại nhiều lần)
const audioCache = new Map();

export function prefetchSpeech(text, code = "auto") {
  const lang = speechLocale(code);
  for (const chunk of splitForSpeech(text)) {
    const key = `${lang}|${chunk}`;
    if (audioCache.has(key)) continue;
    const pending = fetchSpeech(chunk, lang);
    // Lỗi thì bỏ khỏi bộ nhớ tạm để lần đọc sau tải lại
    pending.catch(() => audioCache.delete(key));
    audioCache.set(key, pending);
    if (audioCache.size > 100) audioCache.delete(audioCache.keys().next().value);
  }
}

function playAudio(blob, { rate = 1, onStart, route } = {}) {
  const objectUrl = URL.createObjectURL(blob);

  return new Promise((resolve, reject) => {
    const audio = new Audio(objectUrl);
    currentAudio = audio;
    // Nơi gọi muốn đưa tiếng qua Web Audio (đặt trái/phải) thì nối ở đây
    const unroute = route?.(audio);

    const cleanup = () => {
      unroute?.();
      URL.revokeObjectURL(objectUrl);
      if (currentAudio === audio) currentAudio = null;
    };

    finishCurrent = () => {
      cleanup();
      resolve(true);
    };

    audio.onended = () => {
      cleanup();
      resolve(true);
    };
    audio.onerror = () => {
      cleanup();
      reject(new Error(t("Không phát được tệp âm thanh")));
    };

    audio.playbackRate = rate;
    audio.play().then(
      () => onStart?.(),
      (error) => {
        cleanup();
        reject(error);
      }
    );
  });
}

// `pitch` (0..2) và `voiceIndex` (chọn giọng thứ mấy trong các giọng cùng ngôn ngữ) cho giọng riêng của Siêu thú
function speakUtterance(text, lang, startedIn, { rate = 1, pitch = 1, voiceIndex = 0, onStart } = {}) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return Promise.resolve(false);
  }

  const value = String(text || "").trim();
  if (!value) return Promise.resolve(false);

  const resolvedLang =
    !lang || lang === "auto"
      ? /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(value)
        ? "vi-VN"
        : "en-US"
      : lang.includes("-")
        ? lang
        : `${lang}-${lang.toUpperCase()}`;

  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = resolvedLang;
    utterance.rate = 0.95 * rate;
    utterance.pitch = Math.max(0, Math.min(2, pitch));
    utterance.onstart = () => onStart?.();

    const voices = loadVoices();
    const exact = voices.filter((item) => item.lang === resolvedLang);
    const family = voices.filter((item) =>
      item.lang.toLowerCase().startsWith(String(resolvedLang).split("-")[0].toLowerCase())
    );
    const pool = exact.length ? exact : family;
    const voice = pool.length ? pool[Math.abs(voiceIndex) % pool.length] : null;
    if (voice) utterance.voice = voice;

    utterance.onend = () => resolve(true);
    // Bị hủy giữa chừng không tính là lỗi
    utterance.onerror = () => resolve(startedIn !== session);
    finishCurrent = () => resolve(true);

    window.speechSynthesis.resume();
    window.speechSynthesis.speak(utterance);
  });
}

async function speakWithWebSpeech(chunks, lang, startedIn, options) {
  for (const chunk of chunks) {
    if (!(await speakUtterance(chunk, lang, startedIn, options))) return false;
    if (startedIn !== session) break;
  }
  return true;
}

/** Đọc lần lượt nhiều đoạn { text, lang }; dừng hẳn khi bị `stopSpeaking()` hoặc lượt đọc khác chen vào. */
export async function speakSequence(items) {
  for (const { text, lang } of items.filter((item) => String(item.text || "").trim())) {
    // speakText gọi stopSpeaking() một lần khi bắt đầu
    const mine = session + 1;
    await speakText(text, { lang });
    if (session !== mine) return;
  }
}

/**
 * Ưu tiên Google Translate TTS (đa ngôn ngữ), fallback Web Speech API.
 * Promise kết thúc khi đọc xong hoặc khi bị `stopSpeaking()`.
 * options: { lang, rate (tốc độ đọc), onStart (gọi khi tiếng bắt đầu phát),
 *   route(audio) (nối thẻ audio vào Web Audio, trả về hàm tháo; giọng đọc dự phòng của trình duyệt không nối được) }
 */
export async function speakText(text, options = {}) {
  // Nhạc nền hạ nhỏ trong lúc đọc
  const release = duckBgm();
  try {
    return await readAloud(text, options);
  } finally {
    release();
  }
}

async function readAloud(text, options) {
  const chunks = splitForSpeech(text);
  if (!chunks.length) return false;

  stopSpeaking();

  const lang = speechLocale(options.lang);
  const startedIn = session;
  const requests = new AbortController();
  currentRequests = requests;

  const load = (index) => {
    if (index >= chunks.length) return null;
    const pending = audioCache.get(`${lang}|${chunks[index]}`) || fetchSpeech(chunks[index], lang, requests.signal);
    // Lỗi được xử lý khi tới lượt đọc đoạn này
    pending.catch(() => {});
    return pending;
  };

  let upcoming = load(0);
  for (let index = 0; index < chunks.length; index += 1) {
    try {
      const blob = await upcoming;
      // Người dùng bấm dừng trong lúc đang tải âm thanh
      if (startedIn !== session) return true;
      // Tải trước đoạn kế để đọc liền mạch
      upcoming = load(index + 1);
      await playAudio(blob, options);
      if (startedIn !== session) return true;
    } catch (error) {
      if (startedIn !== session) return true;
      console.warn("Google TTS failed, fallback to Web Speech:", error.message);
      return speakWithWebSpeech(chunks.slice(index), lang, startedIn, options);
    }
  }
  return true;
}
