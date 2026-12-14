// Rồng hộ vệ của cuộn bí kíp: dùng lại tranh quái thú của "Đấu Trường Bài Ma Thuật".
import { artUrl, MONSTERS } from "../../games/magicDuel/monsters";

// `focus` là phần tranh giữ lại khi cắt vào khung: đầu rồng luôn nhìn thấy trên cuộn giấy
const DRAGONS = [
  { id: "storm", glow: "#ef4444", focus: "50% 34%" },
  { id: "black", glow: "#f97316", focus: "50% 20%" },
  { id: "crystal", glow: "#38bdf8", focus: "50% 22%" },
  { id: "sun", glow: "#facc15", focus: "50% 22%" },
];

/** Cùng một bí kíp luôn gặp cùng một con rồng, dù đổi bộ lọc. */
export function dragonOf(examId) {
  const dragon = DRAGONS[Math.abs(Number(examId) || 0) % DRAGONS.length];
  return { ...dragon, src: artUrl(MONSTERS[dragon.id].art) };
}
