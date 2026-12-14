// Agent làm ảnh đại diện, mở khóa theo hạng. Khớp backend (domain/agents.js).
// Ảnh do ggquiz-backend/scripts/cut-game-assets.js cắt vào public/agents (admin giữ bản chân dung).
// `fx` là kiểu hào quang trên bệ đá (styles/agents.css).
import { msg } from "../i18n";
import { rankIndex } from "./ranks";

export const AGENTS_CATALOG = [
  { id: "jett", name: "Jett", tier: "IRON", fx: "wind", element: msg("Lốc gió") },
  { id: "phoenix", name: "Phoenix", tier: "BRONZE", fx: "fire", element: msg("Ngọn lửa") },
  { id: "sage", name: "Sage", tier: "SILVER", fx: "crystal", element: msg("Băng ngọc") },
  { id: "cypher", name: "Cypher", tier: "GOLD", fx: "scan", element: msg("Lưới quét") },
  { id: "reyna", name: "Reyna", tier: "PLATINUM", fx: "soul", element: msg("Linh hồn") },
  { id: "killjoy", name: "Killjoy", tier: "EMERALD", fx: "tech", element: msg("Tia điện") },
  { id: "raze", name: "Raze", tier: "DIAMOND", fx: "blast", element: msg("Thuốc nổ") },
  { id: "omen", name: "Omen", tier: "MASTER", fx: "shadow", element: msg("Sương bóng tối") },
];

export const findAgent = (id) => AGENTS_CATALOG.find((agent) => agent.id === id) || AGENTS_CATALOG[0];
export const isAgentUnlocked = (agent, rankTier) => rankIndex(rankTier) >= rankIndex(agent.tier);
export const agentImage = (id) => `/agents/${findAgent(id).id}.png`;
export const agentPortrait = (id) => `/agents/portraits/${findAgent(id).id}.png`;
