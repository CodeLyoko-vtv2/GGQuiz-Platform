// Bảng thưởng XP, quy đổi GGCoin và mốc lượt lưu: luật nằm ở shared/rules/rewards.js (web hiển thị cùng số).
const { REWARDS, COIN_PER_XP, coinOfXp, reachedMilestones, nextMilestone } = require("../../shared/rules/rewards.js");

module.exports = { REWARDS, COIN_PER_XP, coinOfXp, reachedMilestones, nextMilestone };
