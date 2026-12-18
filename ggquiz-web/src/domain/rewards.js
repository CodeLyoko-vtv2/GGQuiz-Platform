// Bảng cách kiếm XP và GGCoin để hiển thị: số XP, mốc lưu và tỉ lệ GGCoin lấy từ shared/rules (cùng bản với
// backend); ở đây chỉ thêm chữ hiển thị (có dịch) và mô tả giới hạn.
import { msg } from "../i18n";
import { REWARDS, SAVE_MILESTONES as SAVE_RULES, SAVE_THRESHOLDS, COIN_PER_XP, coinOfXp } from "../../../shared/rules/rewards.js";

export const EARN_RULES = [
  { xp: REWARDS.CREATE_SET.xp, title: msg("Tạo bộ thẻ mới từ 5 thuật ngữ"), limit: msg("Tối đa 5 bộ mỗi ngày") },
  { xp: REWARDS.SET_COMPLETE.xp, title: msg("Học hết 100% một bộ thẻ"), limit: msg("Một lần mỗi bộ, tối đa 10 bộ mỗi ngày") },
  { xp: REWARDS.CREATE_EXAM.xp, title: msg("Tạo bí kíp mới từ 5 câu hỏi"), limit: msg("Tối đa 5 bí kíp mỗi ngày") },
  { xp: REWARDS.PRACTICE.xp, title: msg("Làm đề đúng từ 50% số câu (thi thử hoặc thi thật)"), limit: msg("Tối đa 5 lượt mỗi ngày") },
  { xp: REWARDS.CREATE_BACKPACK.xp, title: msg("Tạo hành trang và trang bị học liệu"), limit: msg("Tối đa 3 hành trang mỗi ngày") },
  { xp: REWARDS.STAGE_COMPLETE.xp, title: msg("Vượt qua một chặng hành trang"), limit: msg("Một lần mỗi học liệu, tối đa 10 chặng mỗi ngày") },
  { xp: REWARDS.BACKPACK_COMPLETE.xp, title: msg("Hoàn thành 100% một hành trang"), limit: msg("Tối đa 3 hành trang mỗi ngày") },
  { xp: REWARDS.BOOK_COMPLETE.xp, title: msg("Đọc hết một sách"), limit: msg("Một lần mỗi cuốn") },
  { xp: REWARDS.ROLEPLAY.xp, title: msg("Hoàn thành một buổi luyện hội thoại (từ 4 câu)"), limit: msg("Tối đa 3 buổi mỗi ngày") },
];

export const SAVE_MILESTONES = [
  { title: msg("Bộ thẻ"), steps: SAVE_RULES.studyset.xp, beyond: SAVE_RULES.studyset.every100 },
  { title: msg("Bí kíp và hành trang"), steps: SAVE_RULES.exam.xp, beyond: SAVE_RULES.exam.every100 },
];
export { SAVE_THRESHOLDS, COIN_PER_XP, coinOfXp };
export { RANK_UP_COIN } from "../../../shared/rules/ranks.js";
