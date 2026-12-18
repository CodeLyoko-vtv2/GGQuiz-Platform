// Mười hạng theo XP. Mốc XP dùng chung với backend qua shared/rules/ranks.js.
// `frame`: bề rộng, bề cao ảnh khung và vị trí tâm vòng (từ mép trên), tính theo đường kính lỗ giữa vòng;
// do ggquiz-backend/scripts/cut-game-assets.js in ra.
import { msg } from "../i18n";
import { RANK_TIERS, rankIndex } from "../../../shared/rules/ranks.js";

// id và mốc XP lấy từ shared/rules/ranks.js (cùng bản với backend); ở đây chỉ thêm tên đã dịch và khung ảnh.
const NAMES = {
  IRON: msg("Sắt"),
  BRONZE: msg("Đồng"),
  SILVER: msg("Bạc"),
  GOLD: msg("Vàng"),
  PLATINUM: msg("Bạch Kim"),
  EMERALD: msg("Lục Bảo"),
  DIAMOND: msg("Kim Cương"),
  MASTER: msg("Cao Thủ"),
  GRANDMASTER: msg("Đại Cao Thủ"),
  CHALLENGER: msg("Thách Đấu"),
};
const FRAMES = {
  IRON: { w: 1.838, h: 1.838, cy: 0.93 },
  BRONZE: { w: 1.713, h: 1.713, cy: 0.907 },
  SILVER: { w: 1.736, h: 1.764, cy: 0.932 },
  GOLD: { w: 1.799, h: 1.875, cy: 0.993 },
  PLATINUM: { w: 1.76, h: 1.87, cy: 1 },
  EMERALD: { w: 1.531, h: 1.894, cy: 0.781 },
  DIAMOND: { w: 1.584, h: 1.837, cy: 0.765 },
  MASTER: { w: 1.53, h: 1.841, cy: 0.732 },
  GRANDMASTER: { w: 1.656, h: 1.969, cy: 0.806 },
  CHALLENGER: { w: 1.66, h: 1.944, cy: 0.852 },
};

export const RANKS = RANK_TIERS.map(({ id, min }) => ({ id, name: NAMES[id], min, frame: FRAMES[id] }));

export { rankIndex };
export const rankById = (id) => RANKS[rankIndex(id)];
export const rankFrame = (id) => `/ranks/${rankById(id).id.toLowerCase()}-frame.png`;
export const rankMedal = (id) => `/ranks/${rankById(id).id.toLowerCase()}-medal.png`;

/** { rank, next, ratio (0..1 trong bậc hiện tại), remaining (XP còn thiếu) }. */
export function rankProgress(xp = 0) {
  let index = 0;
  RANKS.forEach((rank, i) => {
    if (xp >= rank.min) index = i;
  });
  const rank = RANKS[index];
  const next = RANKS[index + 1] || null;
  if (!next) return { rank, next, ratio: 1, remaining: 0 };
  return { rank, next, ratio: (xp - rank.min) / (next.min - rank.min), remaining: next.min - xp };
}
