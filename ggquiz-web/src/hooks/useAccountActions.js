// Hành động tài khoản dùng chung cho thanh điều hướng ngang, menu avatar và các hộp thoại: mọi nơi có nút
// "Cửa hàng", "Nạp GGCoin", "Kiếm GGCoin", "Trợ giúp" đều đi qua đây để hành vi luôn giống nhau.
import { useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useUserSettings } from "../context/UserSettingsContext";

export const SHOP_PATH = "/shop";
export const VIP_PATH = "/shop?tab=vip";

export default function useAccountActions() {
  const navigate = useNavigate();
  const { openModal } = useUserSettings();

  const openShop = useCallback((tab) => navigate(tab ? `${SHOP_PATH}?tab=${tab}` : SHOP_PATH), [navigate]);
  const openVip = useCallback(() => navigate(VIP_PATH), [navigate]);
  const openTopUp = useCallback(() => openModal("topup"), [openModal]);
  const openEarnCoins = useCallback(() => openModal("coins"), [openModal]);
  const openHelp = useCallback(() => openModal("help"), [openModal]);

  return useMemo(
    () => ({ openShop, openVip, openTopUp, openEarnCoins, openHelp }),
    [openShop, openVip, openTopUp, openEarnCoins, openHelp]
  );
}
