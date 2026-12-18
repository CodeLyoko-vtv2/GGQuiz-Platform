import { GiCrown } from "react-icons/gi";
import { agentImage, findAgent } from "../../domain/agents";
import { pedestalTier } from "../../domain/leaderboard";
import { rankById } from "../../domain/ranks";
import CharacterPedestalAura from "../common/CharacterPedestalAura";
import PedestalFx from "../cosmetics/PedestalFx";

const PARTICLES = Array.from({ length: 18 }, (_, index) => ({
  "--x": `${8 + ((index * 47) % 84)}%`,
  "--delay": `${-((index * 0.73) % 4.2)}s`,
  "--speed": `${2.6 + ((index * 5) % 7) * 0.35}s`,
  "--scale": 0.6 + ((index * 3) % 5) * 0.2,
}));

/**
 * Agent toàn thân đứng trên bệ đá năng lượng (styles/profileStage.css). Ba người đứng đầu bảng xếp hạng
 * có hào quang Vàng / Bạc / Đồng, người hạng nhất thêm vương miện; còn lại hào quang theo nguyên tố.
 */
function AgentStage({ agentId, rankTier, position, pedestal }) {
  const agent = findAgent(agentId);
  const tier = pedestalTier(position);
  return (
    <div className="gg-stage" data-fx={agent.fx} data-rank={rankById(rankTier).id} data-aura={tier}>
      <span className="gg-stage__beam" aria-hidden="true" />
      <CharacterPedestalAura tier={tier} />
      <PedestalFx id={pedestal} />
      <img className="gg-stage__agent" src={agentImage(agent.id)} alt={agent.name} draggable={false} />
      <div className="gg-stage__particles" aria-hidden="true">
        {PARTICLES.map((style, index) => (
          <i key={index} style={style} />
        ))}
      </div>
      {tier === "gold" ? <GiCrown className="gg-stage__crown" aria-hidden="true" /> : null}
      <p className="gg-stage__name">{agent.name}</p>
    </div>
  );
}

export default AgentStage;
