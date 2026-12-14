// Mười hạng theo XP. Mốc XP phải khớp backend (domain/ranks.js).
// `frame`: bề rộng, bề cao ảnh khung và vị trí tâm vòng (từ mép trên), tính theo đường kính lỗ giữa vòng;
// do ggquiz-backend/scripts/cut-game-assets.js in ra.
import { msg } from "../i18n";

export const RANKS = [
  { id: "IRON", name: msg("Sắt"), min: 0, frame: { w: 1.838, h: 1.838, cy: 0.93 } },
  { id: "BRONZE", name: msg("Đồng"), min: 300, frame: { w: 1.713, h: 1.713, cy: 0.907 } },
  { id: "SILVER", name: msg("Bạc"), min: 800, frame: { w: 1.736, h: 1.764, cy: 0.932 } },
  { id: "GOLD", name: msg("Vàng"), min: 1600, frame: { w: 1.799, h: 1.875, cy: 0.993 } },
  { id: "PLATINUM", name: msg("Bạch Kim"), min: 2800, frame: { w: 1.76, h: 1.87, cy: 1 } },
  { id: "EMERALD", name: msg("Lục Bảo"), min: 4500, frame: { w: 1.531, h: 1.894, cy: 0.781 } },
  { id: "DIAMOND", name: msg("Kim Cương"), min: 7000, frame: { w: 1.584, h: 1.837, cy: 0.765 } },
  { id: "MASTER", name: msg("Cao Thủ"), min: 10500, frame: { w: 1.53, h: 1.841, cy: 0.732 } },
  { id: "GRANDMASTER", name: msg("Đại Cao Thủ"), min: 15000, frame: { w: 1.656, h: 1.969, cy: 0.806 } },
  { id: "CHALLENGER", name: msg("Thách Đấu"), min: 21000, frame: { w: 1.66, h: 1.944, cy: 0.852 } },
];

export const rankIndex = (id) => Math.max(0, RANKS.findIndex((rank) => rank.id === id));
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
