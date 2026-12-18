// Nhân vật đại diện và bậc hạng mở khóa. Thêm nhân vật: thêm một dòng ở shared/rules/agents.js và ở
// ggquiz-web/src/domain/agents.js (hiệu ứng, nguyên tố), đặt ảnh vào public/agents (web) và public/agents (admin).
const { rankIndex } = require("./ranks");

const { AGENT_TIERS: AGENTS_CATALOG, DEFAULT_AGENT } = require("../../shared/rules/agents.js");

const findAgent = (id) => AGENTS_CATALOG.find((agent) => agent.id === id) || null;

const isAgentUnlocked = (agent, rankTier) => rankIndex(rankTier) >= rankIndex(agent.tier);

module.exports = { AGENTS_CATALOG, DEFAULT_AGENT, findAgent, isAgentUnlocked };
