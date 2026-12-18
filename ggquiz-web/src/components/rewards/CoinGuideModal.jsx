// "Kiếm GGCoin": mọi cách có GGCoin (nạp, điểm danh và rương, học tập, thành tựu, thăng hạng, lượt lưu).
// Mở từ số dư trên thanh đầu trang; nút "Nạp GGCoin" ở đầu mở luồng thanh toán.
import { CalendarCheck, ChevronRight, GraduationCap, Medal, Sparkles, TrendingUp, X } from "lucide-react";
import { useUserSettings } from "../../context/UserSettingsContext";
import { EARN_RULES, RANK_UP_COIN, SAVE_MILESTONES, SAVE_THRESHOLDS, coinOfXp } from "../../domain/rewards";
import { CHEST_INFO } from "../../domain/shop";
import useAccountActions from "../../hooks/useAccountActions";
import useEconomy from "../../hooks/useEconomy";
import { intlLocale, t } from "../../i18n";
import Coin from "./Coin";

const CHESTS = ["day5", "day12", "day21", "birthday"];

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <h3 className="flex items-center gap-2 text-sm font-bold text-gg-text">
        <Icon className="h-4 w-4 text-(--gg-accent-text)" aria-hidden="true" />
        {title}
      </h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function CoinGuideModal() {
  const { modal, closeModal, user } = useUserSettings();
  const open = modal === "coins";
  const { data } = useEconomy(open);
  const { openTopUp } = useAccountActions();
  if (!open) return null;
  const number = (value) => Number(value || 0).toLocaleString(intlLocale());
  const dailyCoin = data?.checkIn?.dailyCoin ?? 15;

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
              {t("Số dư: {amount} GGCoin", { amount: number(data?.ggCoin ?? user?.ggCoin) })}
            </p>
          </div>
          <button type="button" onClick={closeModal} aria-label={t("Đóng")} className="gg-tool p-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4">
          {/* Cách nhanh nhất đứng đầu: nạp qua cổng thanh toán */}
          <button type="button" data-sfx onClick={openTopUp} className="gg-earn-topup">
            <Coin className="h-10 w-10 shrink-0" />
            <span className="min-w-0 flex-1 text-left">
              <span className="block font-display text-base font-bold">{t("Nạp GGCoin")}</span>
              <span className="gg-hero__muted block text-xs">
                {t("Thanh toán an toàn, GGCoin được cộng tự động. Lần nạp đầu được nhân đôi.")}
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" />
          </button>

          <Section icon={CalendarCheck} title={t("Điểm danh mỗi ngày")}>
            <p className="text-sm text-gg-muted">
              {t("Điểm danh ở Đồng hồ thời không: +{coin} GGCoin mỗi ngày, giữ chuỗi để mở rương.", { coin: dailyCoin })}
            </p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {CHESTS.map((id) => (
                <li key={id} className="flex items-center gap-2 border border-gg-border px-2 py-1.5">
                  <img src={CHEST_INFO[id].art} alt="" className="h-8 w-8 shrink-0 object-contain" />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-gg-text">{t(CHEST_INFO[id].name)}</span>
                    <span className="block text-[11px] text-gg-muted">{t(CHEST_INFO[id].hint)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={GraduationCap} title={t("Học tập")}>
            <ul className="space-y-1.5">
              {EARN_RULES.map((rule) => (
                <li key={rule.title} className="flex items-center gap-3 border border-gg-border px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gg-text">{t(rule.title)}</span>
                    <span className="block text-xs text-gg-muted">{t(rule.limit)}</span>
                  </span>
                  <span className="shrink-0 text-right text-xs text-gg-muted">
                    <span className="flex items-center justify-end gap-1 text-sm font-bold text-gg-text">
                      +{coinOfXp(rule.xp)} <Coin className="h-4 w-4" />
                    </span>
                    +{rule.xp} XP
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={Medal} title={t("Thành tựu")}>
            <p className="text-sm text-gg-muted">
              {t("Mỗi huy hiệu mở khóa thưởng XP và GGCoin theo độ hiếm (Thường, Hiếm, Sử thi, Huyền thoại).")}
            </p>
          </Section>

          <Section icon={TrendingUp} title={t("Thăng hạng")}>
            <p className="text-sm text-gg-muted">
              {t("Lên hạng mới thưởng thêm {coin} GGCoin nhân với bậc vừa đạt.", { coin: RANK_UP_COIN })}
            </p>
          </Section>

          <Section icon={Sparkles} title={t("Mốc lượt lưu từ người khác (GGCoin)")}>
            <div className="overflow-x-auto">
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
                        <td key={xp}>{number(coinOfXp(xp))}</td>
                      ))}
                      <td>{number(coinOfXp(row.beyond))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

export default CoinGuideModal;
