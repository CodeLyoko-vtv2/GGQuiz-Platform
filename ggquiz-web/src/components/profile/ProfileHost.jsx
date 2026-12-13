import HelpModal from "./HelpModal";
import PremiumModal from "./PremiumModal";
import SettingsModal from "./SettingsModal";

function ProfileHost() {
  return (
    <>
      <SettingsModal />
      <PremiumModal />
      <HelpModal />
    </>
  );
}

export default ProfileHost;
