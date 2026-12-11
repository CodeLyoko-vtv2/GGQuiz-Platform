import HelpModal from "./HelpModal";
import PremiumModal from "./PremiumModal";
import SettingsModal from "./SettingsModal";
import WallpaperLayer from "./WallpaperLayer";

function ProfileHost() {
  return (
    <>
      <WallpaperLayer />
      <SettingsModal />
      <PremiumModal />
      <HelpModal />
    </>
  );
}

export default ProfileHost;
