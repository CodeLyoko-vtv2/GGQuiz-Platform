/** 10 bậc hạng theo tổng XP. Web thêm tên đã dịch và khung ảnh ở ggquiz-web/src/domain/ranks.js. */
export const RANK_TIERS = [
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

/** GGCoin thưởng thêm khi lên tới một bậc. */
export const RANK_UP_COIN = 50;

export const rankIndex = (id) => Math.max(0, RANK_TIERS.findIndex((rank) => rank.id === id));

/** Bậc tương ứng với `xp` (luôn có kết quả, thấp nhất là IRON). */
export function rankOfXp(xp) {
  return [...RANK_TIERS].reverse().find((rank) => xp >= rank.min) || RANK_TIERS[0];
}
