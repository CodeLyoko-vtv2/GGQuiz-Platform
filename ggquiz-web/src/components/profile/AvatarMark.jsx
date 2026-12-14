import { agentPortrait, findAgent } from "../../domain/agents";
import { rankById, rankFrame } from "../../domain/ranks";
import { displayNameOf } from "../../domain/username";

/**
 * Ảnh đại diện: chân dung agent người dùng đang chọn, viền màu và cánh khung theo hạng
 * (styles/agents.css). Khung nhô ra ngoài nhưng không chiếm thêm chỗ trong bố cục.
 */
function AvatarMark({ user, size = "md", className = "" }) {
  const agent = findAgent(user?.selectedAgent);
  const rank = rankById(user?.rankTier);
  const { w, h, cy } = rank.frame;
  return (
    <span
      className={`gg-agent-avatar gg-agent-avatar--${size} ${className}`}
      data-rank={rank.id}
      style={{ "--gg-frame-w": w, "--gg-frame-h": h, "--gg-frame-cy": cy, "--gg-fit": Math.min(0.9, 1.6 / Math.max(w, h)) }}
    >
      <img className="gg-agent-avatar__frame" src={rankFrame(rank.id)} alt="" draggable={false} />
      <img
        className="gg-agent-avatar__face"
        src={agentPortrait(agent.id)}
        alt={displayNameOf(user, agent.name)}
        draggable={false}
      />
    </span>
  );
}

export default AvatarMark;
