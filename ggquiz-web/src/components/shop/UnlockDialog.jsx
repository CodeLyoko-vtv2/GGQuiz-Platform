// Mở khóa một trò chơi bằng Chìa khóa (1 chìa / trò, phá khóa vĩnh viễn) hoặc qua gói VIP. Cửa hàng không
// bán đứt từng trò; thiếu chìa thì mua Chìa khóa bằng GGCoin.
import { useEffect, useState, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { Crown, X } from "lucide-react";
import { buyItem, unlockFeature } from "../../api/economyApi";
import { isTokenValid } from "../../api/client";
import { featureErrorMessage } from "../../api/featureError";
import useAccountActions from "../../hooks/useAccountActions";
import { FEATURE_INFO, ITEM_ART } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { playFx } from "../../utils/fxSounds";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Coin from "../rewards/Coin";
import Padlock from "./Padlock";
import { LockArt } from "./FeatureLockOverlay";
import { closeUnlock, subscribeUnlock, unlockTarget } from "./unlockStore";

const BREAK_MS = 900;

function Content({ feature }) {
  const navigate = useNavigate();
  const { data, error, reload, apply } = useEconomy(isTokenValid());
  const { openTopUp } = useAccountActions();
  const [busy, setBusy] = useState("");
  const [broken, setBroken] = useState(false);
  const info = FEATURE_INFO[feature];
  const number = (value) => value.toLocaleString(intlLocale());
  const owned = broken || Boolean(data?.unlockedFeatures.includes(feature));
  const needed = data?.keysToUnlock ?? 1;
  const keys = data?.gameKeys ?? 0;

  useEffect(() => {
    if (!broken) return undefined;
    const timer = window.setTimeout(closeUnlock, BREAK_MS);
    return () => window.clearTimeout(timer);
  }, [broken]);

  const act = async (kind, work) => {
    setBusy(kind);
    try {
      await work();
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      reload();
    } finally {
      setBusy("");
    }
  };

  const unlock = () =>
    act("unlock", async () => {
      const next = await unlockFeature(feature);
      setBroken(true);
      playFx("lockbreak");
      apply(next);
      toast.success(t("Đã mở khóa {name}", { name: t(info.name) }));
    });

  const buyKey = () =>
    act("buy", async () => {
      apply(await buyItem({ item: "key", quantity: needed - keys }));
      playFx("coin");
      toast.success(t("Đã mua Chìa khóa"));
    });

  const go = (path) => {
    closeUnlock();
    navigate(path);
  };

  const keyPrice = data?.shop.keyPrice ?? 0;
  const missing = Math.max(0, needed - keys);

  return (
    <>
      <div className={`gg-lockstage ${owned ? "gg-lockstage--open" : ""}`}>
        <LockArt />
        <Padlock className="relative h-20 w-20" />
      </div>
      <div className="space-y-4 px-5 py-4">
        <div className="text-center">
          <h2 id="gg-unlock-title" className="text-lg font-bold text-gg-text">
            {t(info.name)}
          </h2>
          <p className="mt-1 text-sm text-gg-muted">{t(info.detail)}</p>
        </div>

        {!isTokenValid() ? (
          <button
            type="button"
            onClick={() => go(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)}
            className="gg-btn-primary w-full px-4 py-3 text-sm font-bold"
          >
            {t("Đăng nhập để mở khóa")}
          </button>
        ) : !data ? (
          error ? (
            <div className="space-y-2 text-center">
              <p className="text-sm text-(--gg-danger-text)">{error}</p>
              <button type="button" onClick={reload} className="gg-btn px-4 py-2 text-sm">
                {t("Thử lại")}
              </button>
            </div>
          ) : (
            <ThematicLoader size="inline" />
          )
        ) : owned ? (
          <p role="status" className="text-center text-sm font-bold text-(--gg-accent-text)">
            {t("Đã mở khóa vĩnh viễn")}
          </p>
        ) : (
          <div className="space-y-2">
            <p className="flex items-center justify-center gap-2 text-sm text-gg-muted">
              <img src={ITEM_ART.key} alt="" className="h-7 w-7 object-contain" />
              {t("Đang có {count} Chìa khóa", { count: keys })}
            </p>
            {missing === 0 ? (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={unlock}
                className="gg-btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-60"
              >
                <img src={ITEM_ART.key} alt="" className="h-6 w-6 object-contain" />
                {t("Dùng {count} Chìa khóa để mở", { count: needed })}
              </button>
            ) : data.ggCoin >= keyPrice * missing ? (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={buyKey}
                className="gg-btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-60"
              >
                <Coin className="h-5 w-5" />
                {t("Mua {count} Chìa khóa với {price} GGCoin", { count: missing, price: number(keyPrice * missing) })}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  closeUnlock();
                  openTopUp();
                }}
                className="gg-btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
              >
                <Coin className="h-5 w-5" />
                {t("Thiếu {amount} GGCoin, nạp thêm", { amount: number(keyPrice * missing - data.ggCoin) })}
              </button>
            )}
            <button
              type="button"
              onClick={() => go("/shop?tab=vip")}
              className="gg-btn flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold"
            >
              <Crown className="h-5 w-5" />
              {t("Hoặc mở trọn bộ với Gói VIP")}
            </button>
            <button type="button" onClick={() => go("/shop?tab=keys")} className="w-full py-1 text-sm font-semibold text-gg-muted underline">
              {t("Xem trong Cửa hàng")}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

function UnlockDialog() {
  const feature = useSyncExternalStore(subscribeUnlock, unlockTarget);

  useEffect(() => {
    if (!feature) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      closeUnlock();
    };
    // Bắt trước các hộp thoại bên dưới để Escape chỉ đóng hộp này
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [feature]);

  if (!FEATURE_INFO[feature]) return null;
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/70 px-3" onClick={closeUnlock}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-unlock-title"
        className="gg-dialog relative max-h-[92dvh] w-full max-w-sm overflow-y-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" onClick={closeUnlock} aria-label={t("Đóng")} className="gg-tool absolute top-2 right-2 z-10 p-2">
          <X className="h-5 w-5" />
        </button>
        <Content key={feature} feature={feature} />
      </div>
    </div>
  );
}

export default UnlockDialog;
