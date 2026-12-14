import { X } from "lucide-react";
import { useUserSettings } from "../../context/UserSettingsContext";
import { EARN_RULES, RANK_UP_COIN, SAVE_MILESTONES, SAVE_THRESHOLDS } from "../../domain/rewards";
import { intlLocale, t } from "../../i18n";
import Coin from "./Coin";

/** Bảng cách kiếm XP và GGCoin, cùng nơi tiêu GGCoin. */
function CoinGuideModal() {
  const { modal, closeModal, user } = useUserSettings();
  if (modal !== "coins") return null;
  const number = (value) => value.toLocaleString(intlLocale());

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 px-4" onClick={closeModal}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-coins-title"
        className="gg-dialog flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-gg-border px-5 py-4">
          <Coin className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <h2 id="gg-coins-title" className="text-lg font-bold text-gg-text">
              {t("Kiếm GGCoin")}
            </h2>
            <p className="text-sm text-gg-muted">
              {t("Số dư: {amount} GGCoin", { amount: number(user?.ggCoin ?? 0) })}
            </p>
          </div>
          <button type="button" onClick={closeModal} aria-label={t("Đóng")} className="gg-tool p-2">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto px-5 py-4">
          <p className="text-sm text-gg-muted">
            {t("Mỗi XP nhận được đi kèm 1 GGCoin. Dùng GGCoin để mua, nâng cấp, cường hóa và dung hợp trợ thủ.")}
          </p>
          <ul className="space-y-2">
            {EARN_RULES.map((rule) => (
              <li key={rule.title} className="flex items-center gap-3 border border-gg-border px-3 py-2">
                <span className="flex-1">
                  <span className="block text-sm font-semibold text-gg-text">{t(rule.title)}</span>
                  <span className="block text-xs text-gg-muted">{t(rule.limit)}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-gg-text">
                  +{rule.xp} <Coin className="h-4 w-4" />
                </span>
              </li>
            ))}
          </ul>
          <div>
            <p className="text-sm font-bold text-gg-text">{t("Mốc lượt lưu từ người khác")}</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-center text-sm">
                <thead className="text-xs text-gg-muted">
                  <tr>
                    <th className="py-1 text-left font-semibold">{t("Lượt lưu")}</th>
                    {SAVE_THRESHOLDS.map((step) => (
                      <th key={step} className="font-semibold">{step}</th>
                    ))}
                    <th className="font-semibold">+100</th>
                  </tr>
                </thead>
                <tbody>
                  {SAVE_MILESTONES.map((row) => (
                    <tr key={row.title} className="border-t border-gg-border">
                      <th className="py-1.5 text-left font-semibold text-gg-text">{t(row.title)}</th>
                      {row.steps.map((xp) => (
                        <td key={xp}>{number(xp)}</td>
                      ))}
                      <td>{number(row.beyond)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-sm text-gg-muted">
            {t("Thăng hạng thưởng thêm: {coin} GGCoin nhân với bậc vừa đạt.", { coin: RANK_UP_COIN })}
          </p>
        </div>
      </div>
    </div>
  );
}

export default CoinGuideModal;
