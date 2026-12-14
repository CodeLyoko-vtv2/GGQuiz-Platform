import { Plus } from "lucide-react";
import { useUserSettings } from "../../context/UserSettingsContext";
import { intlLocale, t } from "../../i18n";
import Coin from "./Coin";

/** Số dư GGCoin trên thanh đầu trang: bấm số dư xem cách kiếm, bấm "+" để nạp. */
function CoinChip({ compact = false }) {
  const { user, openModal } = useUserSettings();
  const amount = (user?.ggCoin ?? 0).toLocaleString(intlLocale());
  const label = t("{amount} GGCoin. Xem cách kiếm thêm", { amount });

  return (
    <div className="gg-coinchip" data-tour="coins">
      <button
        type="button"
        data-sfx="hover"
        onClick={() => openModal("coins")}
        title={label}
        aria-label={label}
        className="gg-coinchip__balance"
      >
        <Coin className="h-6 w-6" />
        <span className={`gg-coinchip__amount ${compact ? "max-xl:hidden" : "max-[420px]:hidden"}`}>{amount}</span>
      </button>
      <button
        type="button"
        data-sfx="hover"
        onClick={() => openModal("topup")}
        title={t("Nạp GGCoin")}
        aria-label={t("Nạp GGCoin")}
        className="gg-coinchip__plus"
      >
        <Plus className="h-4 w-4" strokeWidth={3.5} />
      </button>
    </div>
  );
}

export default CoinChip;
