// Nhân vật (agent) đứng trên vầng hào quang, dùng chung cho bục vinh quang, các dòng từ hạng 4 và
// bất cứ chỗ nào cần "nhân vật của người dùng". Khung cha quyết định kích thước; `--aura-base` /
// `--aura-rise` chỉnh tâm mặt bệ và quãng hạt bay (xem CharacterPedestalAura).
import { agentImage, findAgent } from "../../domain/agents";
import PedestalFx from "../cosmetics/PedestalFx";
import CharacterPedestalAura from "./CharacterPedestalAura";

/** `pedestal`: hiệu ứng bục đứng đang mặc (vật phẩm trang trí), có thể trống. */
function AgentFigure({ agentId, tier = "standard", pedestal, className = "", imageClassName = "", children }) {
  const agent = findAgent(agentId);
  return (
    <span
      className={`gg-figure ${className}`}
      data-fx={agent.fx}
      data-pedestal={pedestal || undefined}
      aria-hidden={children ? undefined : "true"}
    >
      <CharacterPedestalAura tier={tier} />
      <PedestalFx id={pedestal} />
      <img className={`gg-figure__agent ${imageClassName}`} src={agentImage(agent.id)} alt="" draggable={false} />
      {children}
    </span>
  );
}

export default AgentFigure;
