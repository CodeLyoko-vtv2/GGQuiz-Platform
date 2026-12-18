// Agent làm ảnh đại diện, mở khóa theo hạng. Khớp backend (domain/agents.js).
// Ảnh do ggquiz-backend/scripts/cut-game-assets.js cắt vào public/agents (admin giữ bản chân dung).
// `fx` là kiểu hào quang trên bệ đá (styles/agents.css).
import { msg } from "../i18n";
import { rankIndex } from "./ranks";
import { AGENT_TIERS } from "../../../shared/rules/agents.js";

// id, tên và hạng mở khóa lấy từ shared/rules/agents.js; ở đây thêm kiểu hào quang và nguyên tố (có dịch).
const LOOKS = {
  jett: { fx: "wind", element: msg("Lốc gió") },
  phoenix: { fx: "fire", element: msg("Ngọn lửa") },
  sage: { fx: "crystal", element: msg("Băng ngọc") },
  cypher: { fx: "scan", element: msg("Lưới quét") },
  reyna: { fx: "soul", element: msg("Linh hồn") },
  killjoy: { fx: "tech", element: msg("Tia điện") },
  raze: { fx: "blast", element: msg("Thuốc nổ") },
  omen: { fx: "shadow", element: msg("Sương bóng tối") },
};

export const AGENTS_CATALOG = AGENT_TIERS.map((agent) => ({ ...agent, ...LOOKS[agent.id] }));

export const findAgent = (id) => AGENTS_CATALOG.find((agent) => agent.id === id) || AGENTS_CATALOG[0];
export const isAgentUnlocked = (agent, rankTier) => rankIndex(rankTier) >= rankIndex(agent.tier);
export const agentImage = (id) => `/agents/${findAgent(id).id}.png`;
export const agentPortrait = (id) => `/agents/portraits/${findAgent(id).id}.png`;
