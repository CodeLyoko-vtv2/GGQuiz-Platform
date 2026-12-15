// Các hộp thoại tài khoản mở từ thanh đầu và menu ảnh đại diện. Mỗi cái là một gói mã riêng (React.lazy),
// chỉ tải khi được mở lần đầu, để trang đầu tiên nhẹ hơn.
import { lazy, useSyncExternalStore } from "react";
import LazyMount from "../common/LazyMount";
import { subscribeUnlock, unlockTarget } from "../shop/unlockStore";
import { useUserSettings } from "../../context/UserSettingsContext";

const SettingsModal = lazy(() => import("./SettingsModal"));
const HelpModal = lazy(() => import("./HelpModal"));
const CoinGuideModal = lazy(() => import("../rewards/CoinGuideModal"));
const TopUpModal = lazy(() => import("../shop/TopUpModal"));
const UnlockDialog = lazy(() => import("../shop/UnlockDialog"));

function ProfileHost() {
  const { modal } = useUserSettings();
  const unlocking = useSyncExternalStore(subscribeUnlock, unlockTarget);

  return (
    <>
      <LazyMount active={modal === "settings"}>
        <SettingsModal />
      </LazyMount>
      <LazyMount active={Boolean(unlocking)}>
        <UnlockDialog />
      </LazyMount>
      <LazyMount active={modal === "topup"}>
        <TopUpModal />
      </LazyMount>
      <LazyMount active={modal === "help"}>
        <HelpModal />
      </LazyMount>
      <LazyMount active={modal === "coins"}>
        <CoinGuideModal />
      </LazyMount>
    </>
  );
}

export default ProfileHost;
