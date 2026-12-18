// 10 bậc hạng theo tổng XP: luật nằm ở shared/rules/ranks.js (web thêm tên đã dịch và khung ảnh ở ggquiz-web/src/domain/ranks.js).
const { RANK_TIERS, RANK_UP_COIN, rankIndex, rankOfXp } = require("../../shared/rules/ranks.js");

module.exports = { RANKS: RANK_TIERS, RANK_UP_COIN, rankIndex, rankOfXp };
