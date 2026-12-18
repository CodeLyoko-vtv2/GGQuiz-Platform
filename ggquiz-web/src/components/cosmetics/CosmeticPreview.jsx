// Ảnh xem trước một vật phẩm trang trí trên thẻ cửa hàng, dựng bằng đúng thành phần đang hiển thị nó.
import { useUserSettings } from "../../context/UserSettingsContext";
import AgentFigure from "../common/AgentFigure";
import CompanionArt from "../companion/CompanionArt";
import AvatarMark from "../profile/AvatarMark";

function CosmeticPreview({ id, slot }) {
  const { user } = useUserSettings();
  if (slot === "frame") {
    return <AvatarMark user={{ ...user, equippedCosmetics: { frame: id } }} size="xl" />;
  }
  if (slot === "pedestal") {
    return <AgentFigure agentId={user?.selectedAgent} pedestal={id} className="gg-cospreview__figure" />;
  }
  return <CompanionArt art="bat" accessory={id} />;
}

export default CosmeticPreview;
