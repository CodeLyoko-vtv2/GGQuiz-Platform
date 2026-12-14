// Nhân vật đại diện và bậc hạng mở khóa. Thêm nhân vật: thêm một dòng ở đây và ở
// ggquiz-web/src/domain/agents.js, đặt ảnh vào public/agents (web) và public/agents (admin).
const { rankIndex } = require("./ranks");

const AGENTS_CATALOG = [
  { id: "jett", name: "Jett", tier: "IRON" },
  { id: "phoenix", name: "Phoenix", tier: "BRONZE" },
  { id: "sage", name: "Sage", tier: "SILVER" },
  { id: "cypher", name: "Cypher", tier: "GOLD" },
  { id: "reyna", name: "Reyna", tier: "PLATINUM" },
  { id: "killjoy", name: "Killjoy", tier: "EMERALD" },
  { id: "raze", name: "Raze", tier: "DIAMOND" },
  { id: "omen", name: "Omen", tier: "MASTER" },
];

const DEFAULT_AGENT = "jett";

const findAgent = (id) => AGENTS_CATALOG.find((agent) => agent.id === id) || null;

const isAgentUnlocked = (agent, rankTier) => rankIndex(rankTier) >= rankIndex(agent.tier);

module.exports = { AGENTS_CATALOG, DEFAULT_AGENT, findAgent, isAgentUnlocked };
