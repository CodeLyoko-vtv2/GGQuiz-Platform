// "Lộ trình Rank & XP": tiến độ hiện tại, mười bậc hạng kèm khung ảnh đại diện xem trước và mọi cách kiếm XP.
// Mở từ dòng "Xếp hạng" trong menu ảnh đại diện (người đang đăng nhập) và từ khối hạng trên trang hồ sơ
// (người đang được xem). Quy tắc lấy từ domain/ranks.js, domain/rewards.js, domain/achievements.js.
import { useEffect } from "react";
import { CheckCircle2, GraduationCap, Lock, Medal, Sparkles, TrendingUp, X } from "lucide-react";
import AvatarMark from "../profile/AvatarMark";
import { AGENTS_CATALOG } from "../../domain/agents";
import { RARITIES } from "../../domain/achievements";
import { RANKS, rankIndex, rankMedal, rankProgress } from "../../domain/ranks";
import { EARN_RULES, RANK_UP_COIN, SAVE_MILESTONES, SAVE_THRESHOLDS, coinOfXp } from "../../domain/rewards";
import { intlLocale, t } from "../../i18n";
import Coin from "./Coin";

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-wide text-gg-text uppercase">
        <Icon className="h-4 w-4 text-(--gg-accent-text)" aria-hidden="true" />
        {title}
      </h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Reward({ xp }) {
  return (
    <span className="shrink-0 text-right text-xs text-gg-muted">
      <span className="block text-sm font-bold text-gg-text">+{xp} XP</span>
      <span className="inline-flex items-center gap-1">
        +{coinOfXp(xp)} <Coin className="h-3.5 w-3.5" />
      </span>
    </span>
  );
}

/** `person`: { xp, rankTier, selectedAgent, displayName }; `own`: đó là tài khoản đang đăng nhập. */
export default function RankGuideModal({ person, own = true, onClose }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const number = (value) => Number(value || 0).toLocaleString(intlLocale());
  const xp = person?.xp || 0;
  const { rank, next, ratio, remaining } = rankProgress(xp);
  const current = rankIndex(rank.id);
  const agentOfTier = (id) => AGENTS_CATALOG.find((agent) => agent.tier === id);
  const preview = (id) => ({ ...person, rankTier: id, equippedCosmetics: null });

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-ranks-title"
        className="gg-dialog flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden text-left"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="gg-hero gg-rankguide__head flex shrink-0 items-center gap-4 px-5 py-4" data-rank={rank.id}>
          <img src={rankMedal(rank.id)} alt="" className="h-16 w-16 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="gg-hero__eyebrow text-[11px] font-bold tracking-[0.2em] uppercase">
              {own ? t("Lộ trình Rank & XP") : t("Lộ trình Rank & XP của {name}", { name: person?.displayName || "" })}
            </p>
            <h2 id="gg-ranks-title" className="font-display text-2xl font-bold uppercase">
              {t(rank.name)}
            </h2>
            <p className="gg-hero__muted font-mono text-sm font-bold">{number(xp)} XP</p>
            <div
              className="gg-xpbar mt-2"
              role="progressbar"
              aria-label={t("Tiến độ lên hạng")}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(ratio * 100)}
            >
              <span style={{ width: `${Math.max(2, ratio * 100)}%` }} />
            </div>
            <p className="gg-hero__muted mt-1.5 text-xs">
              {next
                ? t("Còn {amount} XP nữa lên {rank}", { amount: number(remaining), rank: t(next.name) })
                : t("Bạn đang ở hạng cao nhất")}
            </p>
          </div>
          <div className="hidden shrink-0 flex-col items-center gap-4 sm:flex">
            <AvatarMark user={preview(rank.id)} size="lg" />
            <span className="gg-hero__muted text-[11px] font-semibold">{t("Khung đang sở hữu")}</span>
          </div>
          <button type="button" onClick={onClose} aria-label={t("Đóng")} className="gg-tool self-start p-2">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <Section icon={TrendingUp} title={t("Các bậc hạng và khung ảnh đại diện")}>
            <ol className="gg-rankladder">
              {RANKS.map((tier, index) => {
                const state = index < current ? "done" : index === current ? "current" : "locked";
                const agent = agentOfTier(tier.id);
                return (
                  <li key={tier.id} className="gg-rankladder__row" data-rank={tier.id} data-state={state}>
                    <AvatarMark user={preview(tier.id)} size="lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-base font-bold text-gg-text uppercase">{t(tier.name)}</span>
                      <span className="block font-mono text-xs text-gg-muted">
                        {tier.min === 0 ? t("Từ 0 XP") : t("Từ {amount} XP", { amount: number(tier.min) })}
                      </span>
                      {agent ? (
                        <span className="block text-xs text-gg-muted">{t("Mở khóa agent {name}", { name: agent.name })}</span>
                      ) : null}
                    </span>
                    <span className="gg-rankladder__state">
                      {state === "current" ? (
                        t("Hiện tại")
                      ) : state === "done" ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t("Đã mở khóa")}
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" aria-hidden="true" /> {t("Chưa mở")}
                        </>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-2 text-xs text-gg-muted">
              {t("Lên hạng mới thưởng thêm {coin} GGCoin nhân với bậc vừa đạt.", { coin: RANK_UP_COIN })}
            </p>
          </Section>

          <Section icon={GraduationCap} title={t("Cách kiếm XP")}>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {EARN_RULES.map((rule) => (
                <li key={rule.title} className="flex items-center gap-3 border border-gg-border px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gg-text">{t(rule.title)}</span>
                    <span className="block text-xs text-gg-muted">{t(rule.limit)}</span>
                  </span>
                  <Reward xp={rule.xp} />
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={Medal} title={t("Thành tựu và chuỗi ngày học")}>
            <p className="text-sm text-gg-muted">
              {t("Giữ chuỗi điểm danh, học đều mỗi ngày và đạt các mốc để mở huy hiệu. Mỗi huy hiệu thưởng XP theo độ hiếm:")}
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {Object.entries(RARITIES).map(([key, rarity]) => (
                <li key={key} className="flex flex-col items-center border border-gg-border px-2 py-2 text-center" data-rarity={key}>
                  <span className="text-xs font-bold text-gg-text">{t(rarity.name)}</span>
                  <Reward xp={rarity.xp} />
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={Sparkles} title={t("Học liệu được cộng đồng lưu")}>
            <p className="text-sm text-gg-muted">
              {t("Khi người khác lưu bộ thẻ, bí kíp hoặc hành trang của bạn, mỗi mốc lượt lưu thưởng XP:")}
            </p>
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
                      {row.steps.map((value) => (
                        <td key={value}>{number(value)} XP</td>
                      ))}
                      <td>{number(row.beyond)} XP</td>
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
