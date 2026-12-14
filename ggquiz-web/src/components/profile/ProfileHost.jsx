import CoinGuideModal from "../rewards/CoinGuideModal";
import TopUpModal from "../shop/TopUpModal";
import UnlockDialog from "../shop/UnlockDialog";
import HelpModal from "./HelpModal";
import SettingsModal from "./SettingsModal";

function ProfileHost() {
  return (
    <>
      <SettingsModal />
      <UnlockDialog />
      <TopUpModal />
      <HelpModal />
      <CoinGuideModal />
    </>
  );
}

export default ProfileHost;
