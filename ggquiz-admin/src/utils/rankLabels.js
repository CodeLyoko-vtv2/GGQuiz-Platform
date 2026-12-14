// Trùng với các hạng của backend (domain/ranks.js)
export const RANK_LABELS = {
  IRON: "Sắt",
  BRONZE: "Đồng",
  SILVER: "Bạc",
  GOLD: "Vàng",
  PLATINUM: "Bạch Kim",
  EMERALD: "Lục Bảo",
  DIAMOND: "Kim Cương",
  MASTER: "Cao Thủ",
  GRANDMASTER: "Đại Cao Thủ",
  CHALLENGER: "Thách Đấu",
};

export const rankLabel = (id) => RANK_LABELS[id] || RANK_LABELS.IRON;
