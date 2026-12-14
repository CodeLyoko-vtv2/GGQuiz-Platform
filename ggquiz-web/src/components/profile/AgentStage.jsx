import { agentImage, findAgent } from "../../domain/agents";
import { rankById } from "../../domain/ranks";

const PARTICLES = Array.from({ length: 18 }, (_, index) => ({
  "--x": `${8 + ((index * 47) % 84)}%`,
  "--delay": `${-((index * 0.73) % 4.2)}s`,
  "--speed": `${2.6 + ((index * 5) % 7) * 0.35}s`,
  "--scale": 0.6 + ((index * 3) % 5) * 0.2,
}));

/** Agent toàn thân đứng trên bệ đá năng lượng; hào quang theo nguyên tố (styles/profileStage.css). */
function AgentStage({ agentId, rankTier }) {
  const agent = findAgent(agentId);
  return (
    <div className="gg-stage" data-fx={agent.fx} data-rank={rankById(rankTier).id}>
      <span className="gg-stage__beam" aria-hidden="true" />
      <span className="gg-stage__aura" aria-hidden="true" />
      <span className="gg-stage__wave" aria-hidden="true" />
      <span className="gg-stage__wave gg-stage__wave--late" aria-hidden="true" />
      <div className="gg-stage__platform" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <img className="gg-stage__agent" src={agentImage(agent.id)} alt={agent.name} draggable={false} />
      <div className="gg-stage__particles" aria-hidden="true">
        {PARTICLES.map((style, index) => (
          <i key={index} style={style} />
        ))}
      </div>
      <p className="gg-stage__name">{agent.name}</p>
    </div>
  );
}

export default AgentStage;
