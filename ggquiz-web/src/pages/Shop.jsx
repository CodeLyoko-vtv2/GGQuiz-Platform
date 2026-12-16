// Cửa hàng GGCoin: Siêu thú, trứng và máy ấp, Chìa khóa mở trò chơi, vật phẩm trang trí, gói VIP và quảng cáo.
// Giá và quyền sở hữu do máy chủ trả (GET /api/economy); trang này chỉ hiển thị và gửi lệnh mua.
import { useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { Check, Minus, Plus } from "lucide-react";
import { buyItem, equipCosmetic } from "../api/economyApi";
import { buyCompanion } from "../api/progressApi";
import { featureErrorMessage } from "../api/featureError";
import AdSpace from "../components/common/AdSpace";
import CosmeticPreview from "../components/cosmetics/CosmeticPreview";
import GameArt from "../components/games/GameArt";
import "../components/games/games.css";
import CompanionArt from "../components/companion/CompanionArt";
import HudDivider from "../components/common/HudDivider";
import ThematicLoader from "../components/common/ThematicLoader";
import Coin from "../components/rewards/Coin";
import CharmArt from "../components/shop/CharmArt";
import EggArt from "../components/shop/EggArt";
import StudyDialog from "../components/studyset/StudyDialog";
import { openUnlock } from "../components/shop/unlockStore";
import { useCompanions } from "../context/CompanionContext";
import { COSMETIC_INFO, SLOTS } from "../domain/cosmetics";
import { companionArt, domainTitles } from "../domain/companions";
import { CHARM_INFO, EGG_INFO, FEATURE_INFO, ITEM_ART, VIP_NAMES } from "../domain/shop";
import useAccountActions from "../hooks/useAccountActions";
import useEconomy from "../hooks/useEconomy";
import { playFx } from "../utils/fxSounds";
import { intlLocale, t } from "../i18n";

const TABS = [
  { id: "companions", get label() { return t("Siêu Thú"); } },
  { id: "eggs", get label() { return t("Trứng & Máy Ấp"); } },
  { id: "keys", get label() { return t("Chìa Khóa"); } },
  { id: "cosmetics", get label() { return t("Trang Trí"); } },
  { id: "vip", get label() { return t("Gói VIP"); } },
  { id: "ads", get label() { return t("Quảng Cáo"); } },
];
// Liên kết cũ: ?tab=unlock là thẻ Chìa Khóa
const ALIASES = { unlock: "keys" };
const MAX_QUANTITY = 20;

const number = (value) => value.toLocaleString(intlLocale());

function Price({ value }) {
  return (
    <span className="gg-shopcard__price">
      <Coin className="h-5 w-5" /> {number(value)}
    </span>
  );
}

function Card({ title, detail, stage, ribbon, children }) {
  return (
    <li className="gg-card gg-shopcard">
      {ribbon ? <span className="gg-shopcard__ribbon">{ribbon}</span> : null}
      <div className="gg-shopcard__stage">{stage}</div>
      <div className="flex-1">
        <h3 className="text-base font-bold text-gg-text">{title}</h3>
        {detail ? <p className="mt-1 text-sm text-gg-muted">{detail}</p> : null}
      </div>
      {children}
    </li>
  );
}

const BuyButton = ({ disabled, onClick, children }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="gg-btn-primary w-full justify-center px-4 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
  >
    {children}
  </button>
);

const Owned = ({ children }) => (
  <p className="flex items-center justify-center gap-1.5 border border-gg-border py-2.5 text-sm font-bold text-gg-muted">
    <Check className="h-4 w-4" /> {children}
  </p>
);

/** Giá + nút mua; thiếu GGCoin thì nút chuyển sang nạp thêm. */
function PriceAndBuy({ price, balance, busy, onBuy, onTopUp, label }) {
  return (
    <div className="space-y-2">
      <Price value={price} />
      {balance >= price ? (
        <BuyButton disabled={busy} onClick={onBuy}>
          {label || t("Mua")}
        </BuyButton>
      ) : (
        <BuyButton onClick={onTopUp}>{t("Thiếu {amount} GGCoin, nạp thêm", { amount: number(price - balance) })}</BuyButton>
      )}
    </div>
  );
}

/** Ô chọn số lượng và nút mua cho vật phẩm cộng dồn. */
function QuantityBuy({ price, balance, busy, onBuy, onTopUp, max = MAX_QUANTITY }) {
  const [picked, setQuantity] = useState(1);
  const quantity = Math.min(picked, max);
  const total = price * quantity;
  const step = (change) => setQuantity((value) => Math.min(max, Math.max(1, value + change)));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Price value={total} />
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => step(-1)} disabled={quantity <= 1} aria-label={t("Bớt một")} className="gg-tool p-1.5 disabled:opacity-40">
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center font-mono text-sm font-bold text-gg-text">{quantity}</span>
          <button type="button" onClick={() => step(1)} disabled={quantity >= max} aria-label={t("Thêm một")} className="gg-tool p-1.5 disabled:opacity-40">
            <Plus className="h-4 w-4" />
          </button>
        </span>
      </div>
      {balance >= total ? (
        <BuyButton disabled={busy} onClick={() => onBuy(quantity)}>
          {t("Mua")}
        </BuyButton>
      ) : (
        <BuyButton onClick={onTopUp}>{t("Thiếu {amount} GGCoin, nạp thêm", { amount: number(total - balance) })}</BuyButton>
      )}
    </div>
  );
}

/** Bùa Đóng Băng Trứng: mua cộng dồn tới mức giữ tối đa. */
function CharmCard({ charm, held, balance, busy, onTopUp, onBuy }) {
  return (
    <Card
      title={t(CHARM_INFO.name)}
      detail={`${t(CHARM_INFO.detail)} ${t("Giữ tối đa {max} lá. Đang có: {count}.", { max: charm.maxHeld, count: held })}`}
      stage={<CharmArt className="h-24 w-20" />}
    >
      {held >= charm.maxHeld ? (
        <Owned>{t("Đã giữ tối đa")}</Owned>
      ) : (
        <QuantityBuy
          price={charm.price}
          max={charm.maxHeld - held}
          balance={balance}
          busy={busy}
          onTopUp={onTopUp}
          onBuy={onBuy}
        />
      )}
    </Card>
  );
}

function PackContents({ pack, unlocked }) {
  const row = (key, icon, text, muted = false) => (
    <li key={key} className="flex items-center gap-2">
      {icon}
      <span className={muted ? "text-gg-muted" : "text-gg-text"}>{text}</span>
    </li>
  );
  const check = <Check className="h-4 w-4 shrink-0 text-(--gg-accent-text)" />;
  return (
    <ul className="flex-1 space-y-1 text-sm">
      {pack.features.map((id) => {
        const have = unlocked.includes(id);
        return row(id, check, have ? `${t(FEATURE_INFO[id].name)} (${t("đã có")})` : t(FEATURE_INFO[id].name), have);
      })}
      {pack.adFree ? row("ads", check, t("Học không quảng cáo")) : null}
      {pack.keys ? row("keys", <img src={ITEM_ART.key} alt="" className="h-4 w-4 object-contain" />, t("{count} Chìa khóa", { count: pack.keys })) : null}
      {pack.incubators
        ? row("inc", <img src={ITEM_ART.incubator} alt="" className="h-4 w-4 object-contain" />, t("{count} Máy Ấp Trứng", { count: pack.incubators }))
        : null}
      {Object.entries(pack.eggs || {}).map(([tier, count]) =>
        row(`egg-${tier}`, <EggArt tier={tier} className="h-4 w-4" />, `${count} × ${t(EGG_INFO[tier].name)}`)
      )}
      {(pack.cosmetics || []).map((id) => row(id, check, t(COSMETIC_INFO[id]?.name || id)))}
    </ul>
  );
}

function Shop() {
  const [params, setParams] = useSearchParams();
  const asked = ALIASES[params.get("tab")] || params.get("tab");
  const tab = TABS.some((item) => item.id === asked) ? asked : TABS[0].id;
  const { openTopUp: topUp } = useAccountActions();
  const { setData: setCompanions } = useCompanions();
  const { data, error, reload, apply } = useEconomy();
  const [busy, setBusy] = useState(false);
  const [confirmPack, setConfirmPack] = useState(null);

  const run = async (work, message) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      playFx("coin");
      if (message) toast.success(message);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      // Giá hoặc số dư đã khác so với màn hình: tải lại
      reload();
    } finally {
      setBusy(false);
    }
  };

  const buy = (body, message) => run(async () => apply(await buyItem(body)), message);
  const recruit = (item) =>
    run(async () => {
      setCompanions(await buyCompanion(item.species));
      await reload();
    }, t("Đã chiêu mộ {name}", { name: item.name }));
  const wear = (slot, id) => run(async () => apply(await equipCosmetic(slot, id)), id ? t("Đã trang bị") : t("Đã tháo"));

  const companionsTab = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.shop.companions.map((item) => (
        <Card
          key={item.species}
          title={item.name}
          detail={t("Chuyên gia {domains}.", { domains: domainTitles(item.domains).map((title) => t(title)).join(", ") })}
          stage={<CompanionArt art={companionArt(item)} />}
        >
          {item.owned ? (
            <Owned>{t("Đã sở hữu")}</Owned>
          ) : (
            <PriceAndBuy
              price={item.price}
              balance={data.ggCoin}
              busy={busy}
              onTopUp={topUp}
              onBuy={() => recruit(item)}
              label={t("Chiêu mộ")}
            />
          )}
        </Card>
      ))}
    </ul>
  );

  const eggsTab = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {data.shop.eggs.map((egg) => (
        <Card
          key={egg.tier}
          title={t(EGG_INFO[egg.tier].name)}
          ribbon={egg.tier === "legendary" ? t("Hiếm nhất") : null}
          detail={`${t(EGG_INFO[egg.tier].detail)} ${t("Chăm {days} ngày, mỗi lần {cost} GGCoin. Đang có: {count}.", {
            days: egg.days,
            cost: egg.careCost,
            count: data.eggs[egg.tier],
          })}`}
          stage={<EggArt tier={egg.tier} className="h-24 w-24" glow={egg.tier !== "common"} />}
        >
          <QuantityBuy
            price={egg.price}
            balance={data.ggCoin}
            busy={busy}
            onTopUp={topUp}
            onBuy={(quantity) => buy({ item: `egg_${egg.tier}`, quantity }, t("Đã mua {name}", { name: t(EGG_INFO[egg.tier].name) }))}
          />
        </Card>
      ))}
      <Card
        title={t("Máy Ấp Trứng")}
        detail={t("Mỗi máy ấp được {uses} lần rồi hỏng. Đang có {count} máy còn dùng được.", {
          uses: data.shop.incubator.uses,
          count: data.incubators,
        })}
        stage={<img src={ITEM_ART.incubator} alt="" />}
      >
        <QuantityBuy
          price={data.shop.incubator.price}
          balance={data.ggCoin}
          busy={busy}
          onTopUp={topUp}
          onBuy={(quantity) => buy({ item: "incubator", quantity }, t("Đã mua Máy Ấp Trứng"))}
        />
      </Card>
      <CharmCard
        charm={data.shop.eggCharm}
        held={data.hatchery.charms.held}
        balance={data.ggCoin}
        busy={busy}
        onTopUp={topUp}
        onBuy={(quantity) => buy({ item: "egg_charm", quantity }, t("Đã mua {name}", { name: t(CHARM_INFO.name) }))}
      />
    </ul>
  );

  const keysTab = () => (
    <div className="space-y-4">
      <p className="text-sm text-gg-muted">
        {t("Bốn trò chơi luyện kỹ năng mở khóa bằng Chìa khóa (mỗi trò 1 chìa) hoặc đi kèm Gói VIP. Chìa khóa mua bằng GGCoin hoặc may mắn nhặt được trong rương điểm danh.")}
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card
          title={t("Chìa khóa")}
          ribbon={t("Đang có {count}", { count: data.gameKeys })}
          detail={t("Phá một ổ khóa trò chơi vĩnh viễn.")}
          stage={<img src={ITEM_ART.key} alt="" />}
        >
          <QuantityBuy
            price={data.shop.keyPrice}
            balance={data.ggCoin}
            busy={busy}
            onTopUp={topUp}
            onBuy={(quantity) => buy({ item: "key", quantity }, t("Đã mua Chìa khóa"))}
          />
        </Card>
        {data.shop.games.map((game) => {
          const info = FEATURE_INFO[game.id];
          if (!info) return null;
          return (
            <Card key={game.id} title={t(info.name)} detail={t(info.detail)} stage={<GameArt gameId={info.gameArt} />}>
              {game.owned ? (
                <Owned>{t("Đã mở khóa")}</Owned>
              ) : (
                <BuyButton onClick={() => openUnlock(game.id)}>
                  <img src={ITEM_ART.key} alt="" className="mr-1.5 inline h-5 w-5 object-contain" />
                  {t("Mở bằng Chìa khóa")}
                </BuyButton>
              )}
            </Card>
          );
        })}
      </ul>
    </div>
  );

  const cosmeticsTab = () => (
    <div className="space-y-6">
      {SLOTS.map((slot) => (
        <section key={slot.id} aria-labelledby={`slot-${slot.id}`}>
          <h2 id={`slot-${slot.id}`} className="mb-3 font-display text-xl font-bold text-gg-text uppercase">
            {t(slot.label)}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data.shop.cosmetics
              .filter((item) => item.slot === slot.id)
              .map((item) => {
                const info = COSMETIC_INFO[item.id];
                const worn = data.cosmetics.equipped[slot.id] === item.id;
                return (
                  <Card
                    key={item.id}
                    title={t(info?.name || item.id)}
                    detail={info ? t(info.detail) : null}
                    ribbon={worn ? t("Đang dùng") : null}
                    stage={<CosmeticPreview id={item.id} slot={slot.id} />}
                  >
                    {item.owned ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => wear(slot.id, worn ? null : item.id)}
                        aria-pressed={worn}
                        className={`${worn ? "gg-btn" : "gg-btn-primary"} w-full justify-center px-4 py-2.5 text-sm font-bold`}
                      >
                        {worn ? t("Tháo ra") : t("Trang bị")}
                      </button>
                    ) : item.price === null ? (
                      <Owned>{t("Chỉ có trong Gói VIP")}</Owned>
                    ) : (
                      <PriceAndBuy
                        price={item.price}
                        balance={data.ggCoin}
                        busy={busy}
                        onTopUp={topUp}
                        onBuy={() => buy({ item: item.id }, t("Đã mua {name}", { name: t(info?.name || item.id) }))}
                      />
                    )}
                  </Card>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );

  const vipTab = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.shop.packs.map((pack) => (
        <li key={pack.id} className="gg-card gg-shopcard" data-vip={pack.id}>
          <span className="gg-shopcard__ribbon">-{pack.discount}%</span>
          <div className="gg-shopcard__stage">
            <img src={pack.id === "vip3" ? "/items/chest-day21.webp" : "/items/chest-day12.webp"} alt="" />
          </div>
          <h3 className="text-base font-bold text-gg-text">{t(VIP_NAMES[pack.id])}</h3>
          <PackContents pack={pack} unlocked={data.unlockedFeatures} />
          {pack.owned ? (
            <Owned>{t("Đã sở hữu")}</Owned>
          ) : (
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <Price value={pack.price} />
                {pack.retail > pack.price ? <s className="font-mono text-sm text-gg-muted">{number(pack.retail)}</s> : null}
              </div>
              {data.ggCoin >= pack.price ? (
                <BuyButton disabled={busy} onClick={() => setConfirmPack(pack)}>
                  {t("Mua gói")}
                </BuyButton>
              ) : (
                <BuyButton onClick={topUp}>
                  {t("Thiếu {amount} GGCoin, nạp thêm", { amount: number(pack.price - data.ggCoin) })}
                </BuyButton>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  const adsTab = () => (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="gg-card p-5 text-center">
        <h3 className="text-lg font-bold text-gg-text">
          {data.adFree ? t("Bạn đang học không quảng cáo") : t("Gỡ bỏ quảng cáo toàn trang")}
        </h3>
        <p className="mt-1 text-sm text-gg-muted">
          {t("Quảng cáo ngắn xuất hiện khi học thẻ đến giữa bộ, vào thi thử, mở sách PDF và đi được nửa hành trang. Mọi Gói VIP đều tắt toàn bộ quảng cáo.")}
        </p>
        {data.adFree ? null : (
          <button type="button" onClick={() => setParams({ tab: "vip" }, { replace: true })} className="gg-btn mt-4 px-5 py-2.5 text-sm font-bold">
            {t("Xem Gói VIP")}
          </button>
        )}
      </div>
      {data.adFree ? null : <AdSpace />}
    </div>
  );

  const panels = { companions: companionsTab, eggs: eggsTab, keys: keysTab, cosmetics: cosmeticsTab, vip: vipTab, ads: adsTab };
  const eggTotal = data ? Object.values(data.eggs).reduce((sum, count) => sum + count, 0) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 md:px-6 gg-launcher-clear">
      <header className="gg-hero gg-ornate p-5 sm:p-6">
        <p className="gg-hero__eyebrow">GGCoin</p>
        <h1 className="font-display text-3xl font-bold uppercase">{t("Cửa hàng")}</h1>
        {data ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold">
            <span className="flex items-center gap-1.5">
              <Coin className="h-5 w-5" /> {number(data.ggCoin)}
            </span>
            <span className="flex items-center gap-1.5">
              <img src={ITEM_ART.key} alt="" className="h-6 w-6 object-contain" />
              {t("{count} Chìa khóa", { count: data.gameKeys })}
            </span>
            <span className="flex items-center gap-1.5">
              <EggArt tier="common" className="h-6 w-6" />
              {t("{count} Trứng Siêu Thú", { count: eggTotal })}
            </span>
            <span className="flex items-center gap-1.5">
              <img src={ITEM_ART.incubator} alt="" className="h-6 w-6 object-contain" />
              {t("{count} Máy Ấp Trứng", { count: data.incubators })}
            </span>
            <button type="button" onClick={topUp} className="gg-btn-primary ml-auto px-4 py-2 text-sm font-bold">
              {t("Nạp GGCoin")}
            </button>
          </div>
        ) : null}
      </header>
      <HudDivider />

      <div role="tablist" aria-label={t("Cửa hàng")} className="flex gap-1 overflow-x-auto border-b border-gg-border">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            data-sfx
            aria-selected={tab === item.id}
            onClick={() => setParams({ tab: item.id }, { replace: true })}
            className={`shrink-0 border-b-2 px-4 py-2.5 font-display text-sm font-bold uppercase ${
              tab === item.id ? "border-gg-accent text-gg-text" : "border-transparent text-gg-muted hover:text-gg-text"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel">
        {data ? (
          panels[tab]()
        ) : error ? (
          <div className="gg-empty space-y-3 p-8 text-center">
            <p className="text-sm text-(--gg-danger-text)">{error}</p>
            <button type="button" onClick={reload} className="gg-btn px-4 py-2 text-sm">
              {t("Thử lại")}
            </button>
          </div>
        ) : (
          <ThematicLoader size="section" />
        )}
      </div>

      {confirmPack ? (
        <StudyDialog title={t(VIP_NAMES[confirmPack.id])} onClose={() => setConfirmPack(null)}>
          <p className="text-sm text-gg-muted">{t("Mua gói này với {price} GGCoin?", { price: number(confirmPack.price) })}</p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmPack(null)} className="gg-btn px-4 py-2 text-sm">
              {t("Hủy")}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                const pack = confirmPack;
                setConfirmPack(null);
                await buy({ item: pack.id, quantity: 1, price: pack.price }, t("Đã mua {name}", { name: t(VIP_NAMES[pack.id]) }));
              }}
              className="gg-btn-primary px-4 py-2 text-sm font-bold"
            >
              {t("Mua gói")}
            </button>
          </div>
        </StudyDialog>
      ) : null}
    </div>
  );
}

export default Shop;
