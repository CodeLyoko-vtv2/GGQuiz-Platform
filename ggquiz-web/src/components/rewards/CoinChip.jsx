import { Plus } from "lucide-react";
import { useUserSettings } from "../../context/UserSettingsContext";
import useAccountActions from "../../hooks/useAccountActions";
import { intlLocale, t } from "../../i18n";
import Coin from "./Coin";

/** Số dư GGCoin trên thanh đầu trang (đồng xu, số dư, khối "+" vàng): một nút duy nhất, mở bảng "Kiếm GGCoin" (trong đó có Nạp GGCoin). */
function CoinChip({ compact = false }) {
  const { user } = useUserSettings();
  const { openEarnCoins } = useAccountActions();
  const amount = (user?.ggCoin ?? 0).toLocaleString(intlLocale());
  const label = t("{amount} GGCoin. Xem cách kiếm thêm", { amount });

  return (
    <button
      type="button"
      data-sfx="hover"
      data-tour="coins"
      onClick={openEarnCoins}
      title={label}
      aria-label={label}
      className="gg-coinchip"
    >
      <Coin className="h-6 w-6" />
      <span className={`gg-coinchip__amount ${compact ? "max-xl:hidden" : "max-[420px]:hidden"}`}>{amount}</span>
      <span className="gg-coinchip__plus" aria-hidden="true">
        <Plus className="h-5 w-5" strokeWidth={4} />
      </span>
    </button>
  );
}

export default CoinChip;
