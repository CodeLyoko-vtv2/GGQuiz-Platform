// Bảng cách kiếm XP và GGCoin để hiển thị. Mỗi khoản XP thưởng kèm COIN_PER_XP lần số đó bằng GGCoin
// (làm tròn). Khớp backend (domain/rewards.js, domain/ranks.js).
import { msg } from "../i18n";

export const EARN_RULES = [
  { xp: 25, title: msg("Tạo bộ thẻ mới từ 5 thuật ngữ"), limit: msg("Tối đa 5 bộ mỗi ngày") },
  { xp: 30, title: msg("Học hết 100% một bộ thẻ"), limit: msg("Một lần mỗi bộ, tối đa 10 bộ mỗi ngày") },
  { xp: 35, title: msg("Tạo bí kíp mới từ 5 câu hỏi"), limit: msg("Tối đa 5 bí kíp mỗi ngày") },
  { xp: 25, title: msg("Làm đề đúng từ 50% số câu (thi thử hoặc thi thật)"), limit: msg("Tối đa 5 lượt mỗi ngày") },
  { xp: 30, title: msg("Tạo hành trang và trang bị học liệu"), limit: msg("Tối đa 3 hành trang mỗi ngày") },
  { xp: 15, title: msg("Vượt qua một chặng hành trang"), limit: msg("Một lần mỗi học liệu, tối đa 10 chặng mỗi ngày") },
  { xp: 80, title: msg("Hoàn thành 100% một hành trang"), limit: msg("Tối đa 3 hành trang mỗi ngày") },
  { xp: 50, title: msg("Đọc hết một sách"), limit: msg("Một lần mỗi cuốn") },
  { xp: 25, title: msg("Hoàn thành một buổi luyện hội thoại (từ 4 câu)"), limit: msg("Tối đa 3 buổi mỗi ngày") },
];

export const SAVE_MILESTONES = [
  { title: msg("Bộ thẻ"), steps: [50, 120, 250, 450, 900], beyond: 1000 },
  { title: msg("Bí kíp và hành trang"), steps: [60, 150, 300, 550, 1100], beyond: 1200 },
];
export const SAVE_THRESHOLDS = [5, 15, 30, 50, 100];

export const RANK_UP_COIN = 50;
export const COIN_PER_XP = 0.4;
export const coinOfXp = (xp) => Math.round(Math.max(0, xp) * COIN_PER_XP);
