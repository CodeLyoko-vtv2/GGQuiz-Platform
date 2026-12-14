// Cửa hàng GGCoin: trợ thủ, mở khóa tính năng, gói VIP và quảng cáo.
import { useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import { Check, Minus, Plus } from "lucide-react";
import { buyItem } from "../api/economyApi";
import { buyCompanion } from "../api/progressApi";
import { featureErrorMessage } from "../api/featureError";
import AdSpace from "../components/common/AdSpace";
import GameArt from "../components/games/GameArt";
import "../components/games/games.css";
import CompanionArt from "../components/companion/CompanionArt";
import HudDivider from "../components/common/HudDivider";
import ThematicLoader from "../components/common/ThematicLoader";
import Coin from "../components/rewards/Coin";
import Padlock from "../components/shop/Padlock";
import StudyDialog from "../components/studyset/StudyDialog";
import { openUnlock } from "../components/shop/unlockStore";
import { useCompanions } from "../context/CompanionContext";
import { useUserSettings } from "../context/UserSettingsContext";
import { SPECIES } from "../domain/companions";
import { FEATURE_INFO, ITEM_ART, VIP_NAMES } from "../domain/shop";
import useEconomy from "../hooks/useEconomy";
import { playFx } from "../utils/fxSounds";
import { intlLocale, t } from "../i18n";

const TABS = [
  { id: "companions", get label() { return t("Trợ Thủ"); } },
  { id: "unlock", get label() { return t("Mở Khóa Tính Năng"); } },
  { id: "vip", get label() { return t("Gói VIP"); } },
  { id: "ads", get label() { return t("Quảng Cáo"); } },
];
const MAX_QUANTITY = 99;

const number = (value) => value.toLocaleString(intlLocale());

function Price({ value }) {
  return (
    <span className="gg-shopcard__price">
      <Coin className="h-5 w-5" /> {number(value)}
    </span>
  );
}

function Stage({ children }) {
  return <div className="gg-shopcard__stage">{children}</div>;
}

function Card({ title, detail, stage, ribbon, children }) {
  return (
    <li className="gg-card gg-shopcard">
      {ribbon ? <span className="gg-shopcard__ribbon">{ribbon}</span> : null}
      <Stage>{stage}</Stage>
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

/** Ô chọn số lượng và nút mua cho vật phẩm cộng dồn. */
function QuantityBuy({ price, balance, busy, onBuy, onTopUp }) {
  const [quantity, setQuantity] = useState(1);
  const total = price * quantity;
  const step = (change) => setQuantity((value) => Math.min(MAX_QUANTITY, Math.max(1, value + change)));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Price value={total} />
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => step(-1)} disabled={quantity <= 1} aria-label={t("Bớt một")} className="gg-tool p-1.5 disabled:opacity-40">
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center font-mono text-sm font-bold text-gg-text">{quantity}</span>
          <button type="button" onClick={() => step(1)} disabled={quantity >= MAX_QUANTITY} aria-label={t("Thêm một")} className="gg-tool p-1.5 disabled:opacity-40">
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

function Shop() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((item) => item.id === params.get("tab")) ? params.get("tab") : TABS[0].id;
  const { openModal } = useUserSettings();
  const { setData: setCompanions } = useCompanions();
  const { data, error, reload, apply } = useEconomy();
  const [busy, setBusy] = useState(false);
  const [confirmPack, setConfirmPack] = useState(null);
  const topUp = () => openModal("topup");

  const run = async (work, message) => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
      playFx("coin");
      toast.success(message);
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

  const companionsTab = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.shop.companions.map((item) => (
        <Card
          key={item.species}
          title={item.name}
          detail={
            item.species === "thanh-giap" ? t("Chuyên gia Công nghệ Thông tin.") : t("Chuyên gia Sư phạm Ngoại ngữ.")
          }
          stage={<CompanionArt art={SPECIES[item.species]?.art} />}
        >
          {item.owned ? (
            <Owned>{t("Đã sở hữu")}</Owned>
          ) : (
            <div className="space-y-2">
              <Price value={item.price} />
              {data.ggCoin >= item.price ? (
                <BuyButton disabled={busy} onClick={() => recruit(item)}>
                  {t("Chiêu mộ")}
                </BuyButton>
              ) : (
                <BuyButton onClick={topUp}>
                  {t("Thiếu {amount} GGCoin, nạp thêm", { amount: number(item.price - data.ggCoin) })}
                </BuyButton>
              )}
            </div>
          )}
        </Card>
      ))}
      <Card
        title={t("Máy Ấp Trứng")}
        detail={t("Cùng 1 Trứng Trợ Thủ để ấp ra một trợ thủ ngẫu nhiên. Đang có: {count}.", { count: data.incubators })}
        stage={<img src={ITEM_ART.incubator} alt="" />}
      >
        <QuantityBuy
          price={data.shop.incubatorPrice}
          balance={data.ggCoin}
          busy={busy}
          onTopUp={topUp}
          onBuy={(quantity) =>
            buy({ item: "incubator", quantity, price: data.shop.incubatorPrice }, t("Đã mua Máy Ấp Trứng"))
          }
        />
      </Card>
    </ul>
  );

  const unlockTab = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.shop.features.map((item) => {
        const info = FEATURE_INFO[item.id];
        if (!info) return null;
        return (
          <Card
            key={item.id}
            title={t(info.name)}
            detail={t(info.detail)}
            stage={
              info.gameArt ? (
                <GameArt gameId={info.gameArt} />
              ) : (
                <Padlock className="h-20 w-20" />
              )
            }
          >
            {item.owned ? (
              <Owned>{t("Đã sở hữu")}</Owned>
            ) : (
              <div className="space-y-2">
                <Price value={item.price} />
                <BuyButton onClick={() => openUnlock(item.id)}>{t("Mở khóa")}</BuyButton>
              </div>
            )}
          </Card>
        );
      })}
      <Card
        title={t("Mảnh Chìa Khóa")}
        detail={t("Gom đủ {needed} mảnh để phá một ổ khóa vĩnh viễn. Đang có: {count}.", {
          needed: data.shardsToUnlock,
          count: data.keyShards,
        })}
        stage={<img src={ITEM_ART.shard} alt="" />}
      >
        <QuantityBuy
          price={data.shop.shardPrice}
          balance={data.ggCoin}
          busy={busy}
          onTopUp={topUp}
          onBuy={(quantity) =>
            buy({ item: "shard", quantity, price: data.shop.shardPrice }, t("Đã mua Mảnh Chìa Khóa"))
          }
        />
      </Card>
    </ul>
  );

  const vipTab = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.shop.packs.map((pack) => (
        <li key={pack.id} className="gg-card gg-shopcard">
          <span className="gg-shopcard__ribbon">-{pack.discount}%</span>
          <Stage>
            <img
              src={pack.id === "vip5" || pack.id === "vip4" ? "/items/chest-day21.webp" : "/items/chest-day12.webp"}
              alt=""
            />
          </Stage>
          <h3 className="text-base font-bold text-gg-text">{t(VIP_NAMES[pack.id])}</h3>
          <ul className="flex-1 space-y-1 text-sm">
            {pack.features.map((id) => {
              const have = data.unlockedFeatures.includes(id);
              return (
                <li key={id} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-(--gg-accent-text)" />
                  <span className={have ? "text-gg-muted" : "text-gg-text"}>
                    {t(FEATURE_INFO[id].name)}
                    {have ? <span className="text-xs"> ({t("đã có")})</span> : null}
                  </span>
                </li>
              );
            })}
            {pack.shards ? (
              <li className="flex items-center gap-2 text-gg-text">
                <img src={ITEM_ART.shard} alt="" className="h-4 w-4 object-contain" />
                {t("{count} Mảnh Chìa Khóa", { count: pack.shards })}
              </li>
            ) : null}
            {pack.incubators ? (
              <li className="flex items-center gap-2 text-gg-text">
                <img src={ITEM_ART.incubator} alt="" className="h-4 w-4 object-contain" />
                {t("{count} Máy Ấp Trứng", { count: pack.incubators })}
              </li>
            ) : null}
          </ul>
          {pack.owned ? (
            <Owned>{t("Đã sở hữu")}</Owned>
          ) : (
            <div className="space-y-2">
              <div className="flex items-baseline gap-2">
                <Price value={pack.price} />
                {pack.retail > pack.price ? (
                  <s className="font-mono text-sm text-gg-muted">{number(pack.retail)}</s>
                ) : null}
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
        <p className="text-xs font-bold tracking-[0.2em] text-(--gg-accent-text) uppercase">{t("Sắp mở bán")}</p>
        <h3 className="mt-2 text-lg font-bold text-gg-text">{t("Gỡ bỏ quảng cáo toàn trang")}</h3>
        <p className="mt-1 text-sm text-gg-muted">
          {t("Sắp mở bán khi kích hoạt Google AdSense. Hiện trang web chỉ có một ô quảng cáo ở Đại sảnh huyền thoại.")}
        </p>
        <button type="button" disabled className="gg-btn mt-4 px-5 py-2.5 text-sm font-bold disabled:opacity-50">
          {t("Chưa mở bán")}
        </button>
      </div>
      <AdSpace />
    </div>
  );

  const panels = { companions: companionsTab, unlock: unlockTab, vip: vipTab, ads: adsTab };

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
              <img src={ITEM_ART.shard} alt="" className="h-6 w-6 object-contain" />
              {t("{count} Mảnh Chìa Khóa", { count: data.keyShards })}
            </span>
            <span className="flex items-center gap-1.5">
              <img src={ITEM_ART.egg} alt="" className="h-6 w-6 object-contain" />
              {t("{count} Trứng Trợ Thủ", { count: data.companionEggs })}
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
        {tab === "ads" ? (
          adsTab()
        ) : data ? (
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
          <p className="text-sm text-gg-muted">
            {t("Mua gói này với {price} GGCoin?", { price: number(confirmPack.price) })}
          </p>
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
