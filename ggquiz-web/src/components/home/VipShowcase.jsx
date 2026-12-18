// Banner gói VIP ở Đại sảnh huyền thoại (styles/vipShowcase.css). Giá, mức giảm và quà lấy từ cửa hàng.
// `tower`: bản cột dọc hẹp ở cột phải (neo khi cuộn); mặc định là bản ngang nằm giữa trang trên màn hẹp.
import { useId } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import { GiCrown } from "react-icons/gi";
import { EGG_INFO, ITEM_ART, VIP_NAMES } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { VIP_PATH } from "../../hooks/useAccountActions";
import { intlLocale, t } from "../../i18n";
import Coin from "../rewards/Coin";
import EggArt from "../shop/EggArt";

const PERKS = [
  { id: "games", get text() { return t("Mở khóa trò chơi theo gói"); } },
  { id: "ads", get text() { return t("Học không quảng cáo"); } },
  { id: "gifts", get text() { return t("Kèm Chìa khóa, Trứng linh thú và Máy Ấp Trứng"); } },
  { id: "frame", get text() { return t("Khung Vương Miện VIP độc quyền (VIP 3)"); } },
];

/** Quà trong gói: chìa khóa, máy ấp, trứng theo bậc. */
function Gifts({ pack }) {
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs text-(--gg-hero-muted)">
      {pack.keys ? (
        <span className="inline-flex items-center gap-1" title={t("{count} Chìa khóa", { count: pack.keys })}>
          <img src={ITEM_ART.key} alt={t("Chìa khóa")} className="h-4 w-4 object-contain" />×{pack.keys}
        </span>
      ) : null}
      {pack.incubators ? (
        <span className="inline-flex items-center gap-1" title={t("{count} Máy Ấp Trứng", { count: pack.incubators })}>
          <img src={ITEM_ART.incubator} alt={t("Máy Ấp Trứng")} className="h-4 w-4 object-contain" />×{pack.incubators}
        </span>
      ) : null}
      {Object.entries(pack.eggs || {}).map(([tier, count]) => (
        <span key={tier} className="inline-flex items-center gap-1" title={t(EGG_INFO[tier].name)}>
          <EggArt tier={tier} className="h-4 w-4" />×{count}
        </span>
      ))}
    </span>
  );
}

function PackTile({ pack }) {
  return (
    <li>
      <Link to={VIP_PATH} className="gg-vip__pack" data-pack={pack.id} data-sfx="hover">
        {pack.discount > 0 ? <span className="gg-vip__off">-{pack.discount}%</span> : null}
        <span className="gg-vip__packname">{t(VIP_NAMES[pack.id])}</span>
        <span className="text-xs text-(--gg-hero-muted)">
          {t("Mở {count} trò chơi", { count: pack.features.length })}
        </span>
        <Gifts pack={pack} />
        <span className="gg-vip__price">
          {pack.owned ? (
            <>
              <Check className="h-4 w-4" /> {t("Đã sở hữu")}
            </>
          ) : (
            <>
              <Coin className="h-4 w-4" /> {pack.price.toLocaleString(intlLocale())}
            </>
          )}
        </span>
      </Link>
    </li>
  );
}

function VipShowcase({ tower = false }) {
  const titleId = useId();
  const { data } = useEconomy();
  const packs = data?.shop.packs || [];
  const bestDiscount = packs.length ? Math.max(...packs.map((pack) => pack.discount)) : 0;
  const ownedPack = [...packs].reverse().find((pack) => pack.owned);
  const title = ownedPack
    ? t("Bạn đang sở hữu {name}", { name: t(VIP_NAMES[ownedPack.id]) })
    : bestDiscount
      ? t("Mở khóa trọn bộ, tiết kiệm tới {percent}%", { percent: bestDiscount })
      : t("Mở khóa trọn bộ, tiết kiệm hơn mua lẻ");

  return (
    <section className="gg-hero gg-ornate gg-vip" data-tower={tower || undefined} aria-labelledby={titleId}>
      <div className="gg-vip__head">
        <div className="min-w-0 flex-1">
          <p className="gg-hero__eyebrow flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase">
            <GiCrown className="h-5 w-5" aria-hidden="true" />
            {t("Gói VIP")}
          </p>
          <h2 id={titleId} className="gg-vip__title mt-1 font-display font-bold uppercase">
            {title}
          </h2>
          <ul className="gg-vip__perks mt-3 text-sm">
            {PERKS.map((perk) => (
              <li key={perk.id} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-(--gg-hero-accent)" />
                {perk.text}
              </li>
            ))}
          </ul>
        </div>
        <Link to={VIP_PATH} data-sfx className="gg-btn-primary gg-vip__cta shrink-0 px-6 py-3 text-base">
          {ownedPack ? t("Xem đặc quyền") : t("Nâng cấp VIP")}
          <ChevronRight className="h-5 w-5" />
        </Link>
      </div>
      {packs.length ? (
        <ul className="gg-vip__packs" aria-label={t("Gói VIP")}>
          {packs.map((pack) => (
            <PackTile key={pack.id} pack={pack} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default VipShowcase;
