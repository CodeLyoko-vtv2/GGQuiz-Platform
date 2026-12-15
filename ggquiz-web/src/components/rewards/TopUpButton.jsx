import { Plus } from "lucide-react";
import useAccountActions from "../../hooks/useAccountActions";
import { t } from "../../i18n";
import Coin from "./Coin";

/** "Nạp GGCoin" đứng riêng đầu cụm nút bên phải thanh đầu trang: đồng xu có dấu cộng, viền sáng nổi bật. */
function TopUpButton({ compact = false }) {
  const { openTopUp } = useAccountActions();
  return (
    <button
      type="button"
      data-sfx="hover"
      onClick={openTopUp}
      title={t("Nạp GGCoin")}
      aria-label={t("Nạp GGCoin")}
      className="gg-topup-btn"
    >
      <span className="gg-topup-btn__icon" aria-hidden="true">
        <Coin className="h-5 w-5" />
        <Plus className="gg-topup-btn__plus" strokeWidth={4} />
      </span>
      <span className={`gg-topup-btn__label ${compact ? "max-2xl:hidden" : "max-lg:hidden"}`}>{t("Nạp")}</span>
    </button>
  );
}

export default TopUpButton;
