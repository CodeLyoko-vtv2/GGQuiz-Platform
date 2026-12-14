// 10 bậc hạng theo tổng XP. Web có bản tương ứng ở ggquiz-web/src/domain/ranks.js: sửa thì sửa cả hai.

const RANKS = [
  { id: "IRON", name: "Sắt", min: 0 },
  { id: "BRONZE", name: "Đồng", min: 300 },
  { id: "SILVER", name: "Bạc", min: 800 },
  { id: "GOLD", name: "Vàng", min: 1600 },
  { id: "PLATINUM", name: "Bạch Kim", min: 2800 },
  { id: "EMERALD", name: "Lục Bảo", min: 4500 },
  { id: "DIAMOND", name: "Kim Cương", min: 7000 },
  { id: "MASTER", name: "Cao Thủ", min: 10500 },
  { id: "GRANDMASTER", name: "Đại Cao Thủ", min: 15000 },
  { id: "CHALLENGER", name: "Thách Đấu", min: 21000 },
];

/** GGCoin thưởng thêm khi lên tới một bậc: bậc càng cao thưởng càng nhiều. */
const RANK_UP_COIN = 100;

const rankIndex = (id) => Math.max(0, RANKS.findIndex((rank) => rank.id === id));

function rankOfXp(xp) {
  return [...RANKS].reverse().find((rank) => xp >= rank.min) || RANKS[0];
}

module.exports = { RANKS, RANK_UP_COIN, rankIndex, rankOfXp };
