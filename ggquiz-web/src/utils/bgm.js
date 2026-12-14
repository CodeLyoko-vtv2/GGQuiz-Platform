/**
 * Nhạc nền "Gunny Lobby", phát lặp. Trình duyệt chỉ cho phát sau khi người dùng chạm vào trang.
 * Trò chơi, phòng thi và mic "giữ" nhạc (holdBgm) để tạm dừng; lời đọc và cuộc gọi hội thoại thì
 * hạ nhỏ (duckBgm), mức nhỏ nhất đang hiệu lực được áp dụng.
 */
import { soundSettings, subscribeSound } from "./soundSettings";

const SRC = "/audio/gunny-lobby.mp3";
/** Phần âm lượng nhạc còn lại khi đang đọc và khi đang trong cuộc gọi hội thoại. */
export const BGM_DUCK = { speech: 0.25, call: 0.08 };
// Thanh âm lượng 0–100% ứng với 0–0.30 của trình phát để nhạc không át tiếng hiệu ứng
const MAX_VOLUME = 0.3;

let player = null;
let interacted = false;
let holds = 0;
const ducks = new Set();

function sync() {
  const { bgmOn, bgmVolume } = soundSettings();
  const play = bgmOn && bgmVolume > 0 && interacted && !holds;
  if (!play) {
    player?.pause();
    return;
  }
  if (!player) {
    player = new Audio(SRC);
    player.loop = true;
    player.preload = "auto";
  }
  player.volume = (bgmVolume / 100) * MAX_VOLUME * Math.min(1, ...[...ducks].map((duck) => duck.level));
  // Bị chặn tự phát thì lần chạm sau thử lại
  if (player.paused) player.play().catch(() => {});
}

// Thẻ audio / video trên trang (bài nghe trong sách, đề thi) đang phát thì nhạc nền tạm dừng.
const media = new Set();
let mediaRelease = null;
let mediaTimer = 0;

function checkMedia() {
  // Phần tử bị gỡ khỏi trang không còn báo "pause" lên document
  for (const element of media) if (!element.isConnected || element.paused || element.muted) media.delete(element);
  if (media.size) {
    mediaRelease ||= holdBgm();
    mediaTimer ||= window.setInterval(checkMedia, 1000);
    return;
  }
  mediaRelease?.();
  mediaRelease = null;
  window.clearInterval(mediaTimer);
  mediaTimer = 0;
}

function onMedia(event) {
  if (!(event.target instanceof HTMLMediaElement)) return;
  if (event.type === "play") media.add(event.target);
  checkMedia();
}

/** Gắn một lần khi ứng dụng chạy. */
export function startBgm() {
  const wake = () => {
    interacted = true;
    sync();
  };
  document.addEventListener("pointerdown", wake, true);
  document.addEventListener("keydown", wake, true);
  const unsubscribe = subscribeSound(sync);
  const mediaEvents = ["play", "pause", "ended"];
  mediaEvents.forEach((name) => document.addEventListener(name, onMedia, true));
  return () => {
    document.removeEventListener("pointerdown", wake, true);
    document.removeEventListener("keydown", wake, true);
    unsubscribe();
    mediaEvents.forEach((name) => document.removeEventListener(name, onMedia, true));
    player?.pause();
  };
}

function counted(change) {
  change(1);
  sync();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    change(-1);
    sync();
  };
}

/** Tạm dừng nhạc nền; trả về hàm nhả. */
export const holdBgm = () => counted((step) => (holds += step));

/** Hạ nhỏ nhạc nền (mặc định mức lúc đọc); trả về hàm nhả. */
export function duckBgm(level = BGM_DUCK.speech) {
  const duck = { level };
  ducks.add(duck);
  sync();
  return () => {
    if (ducks.delete(duck)) sync();
  };
}
