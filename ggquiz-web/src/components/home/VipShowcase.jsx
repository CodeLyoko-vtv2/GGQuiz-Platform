// Banner gói VIP ở Đại sảnh huyền thoại (styles/vipShowcase.css). Giá và mức giảm lấy từ cửa hàng.
import { Link } from "react-router-dom";
import { Check, ChevronRight } from "lucide-react";
import { GiCrown } from "react-icons/gi";
import { ITEM_ART, VIP_NAMES } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { intlLocale, t } from "../../i18n";
import Coin from "../rewards/Coin";

export const VIP_SHOP_PATH = "/shop?tab=vip";

// Đặc quyền của gói đầy đủ nhất; gói nhỏ hơn mở một phần
const PERKS = [
  { get text() { return t("Mở khóa trọn bộ trò chơi"); } },
  { get text() { return t("Học 1:N, một thuật ngữ nhiều định nghĩa"); } },
  { get text() { return t("Tổ chức thi vô hạn"); } },
  { get text() { return t("Trang bị hành trang không giới hạn"); } },
];

function PackTile({ pack }) {
  return (
    <li>
      <Link to={VIP_SHOP_PATH} className="gg-vip__pack" data-pack={pack.id}>
        <span className="gg-vip__off">-{pack.discount}%</span>
        <span className="gg-vip__packname">{t(VIP_NAMES[pack.id])}</span>
        <span className="text-xs text-(--gg-hero-muted)">
          {t("Mở {count} tính năng", { count: pack.features.length })}
        </span>
        <span className="flex items-center gap-2 text-xs text-(--gg-hero-muted)">
          {pack.shards ? (
            <span className="inline-flex items-center gap-1" title={t("{count} Mảnh Chìa Khóa", { count: pack.shards })}>
              <img src={ITEM_ART.shard} alt={t("Mảnh Chìa Khóa")} className="h-4 w-4 object-contain" />×{pack.shards}
            </span>
          ) : null}
          {pack.incubators ? (
            <span className="inline-flex items-center gap-1" title={t("{count} Máy Ấp Trứng", { count: pack.incubators })}>
              <img src={ITEM_ART.incubator} alt={t("Máy Ấp Trứng")} className="h-4 w-4 object-contain" />×{pack.incubators}
            </span>
          ) : null}
        </span>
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

function VipShowcase() {
  const { data } = useEconomy();
  const packs = data?.shop.packs || [];
  const bestDiscount = packs.length ? Math.max(...packs.map((pack) => pack.discount)) : 0;

  return (
    <section className="gg-hero gg-ornate gg-vip" aria-labelledby="vip-title">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <p className="gg-hero__eyebrow flex items-center gap-2 text-xs font-bold tracking-[0.2em] uppercase">
            <GiCrown className="h-5 w-5" aria-hidden="true" />
            {t("{count} Gói VIP Combo Tiết Kiệm", { count: packs.length || 5 })}
          </p>
          <h2 id="vip-title" className="mt-1 font-display text-3xl font-bold uppercase sm:text-4xl">
            {bestDiscount
              ? t("Mở khóa trọn bộ, tiết kiệm tới {percent}%", { percent: bestDiscount })
              : t("Mở khóa trọn bộ, tiết kiệm hơn mua lẻ")}
          </h2>
          <ul className="mt-3 grid gap-x-5 gap-y-1.5 text-sm sm:grid-cols-2">
            {PERKS.map((perk) => (
              <li key={perk.text} className="flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0 text-(--gg-hero-accent)" />
                {perk.text}
              </li>
            ))}
          </ul>
          <p className="gg-hero__muted mt-2 text-sm">{t("Kèm quà tặng Mảnh Chìa Khóa và Máy Ấp Trứng.")}</p>
        </div>
        <Link to={VIP_SHOP_PATH} data-sfx className="gg-btn-primary gg-vip__cta shrink-0 px-8 py-4 text-lg">
          {t("Nạp VIP ngay")}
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
