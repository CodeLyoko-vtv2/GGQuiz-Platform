// Cửa hàng trang bị: mở giữa mỗi đợt hoặc bất cứ lúc nào trong trận (trận đứng lại).
import { useEffect, useRef } from "react";
import { Check, CloudLightning, Droplet, Footprints, Play } from "lucide-react";
import { ITEM_TEXT } from "./labels";
import { ITEM_IDS, ITEMS } from "../../../domain/windBlade/config";
import { t } from "../../../i18n";

const ICONS = { chain: CloudLightning, lifesteal: Droplet, boots: Footprints };

export default function ShopDialog({ hud, intermission, onBuy, onContinue }) {
  const continueRef = useRef(null);

  useEffect(() => {
    continueRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="absolute inset-0 z-20 flex overflow-y-auto bg-black/70 p-3">
      <div className="gg-dialog m-auto w-full max-w-2xl p-4 sm:p-5" role="dialog" aria-label={t("Cửa hàng")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-display text-2xl font-bold uppercase">
            {intermission ? t("Đã qua đợt {wave}", { wave: hud.wave }) : t("Cửa hàng")}
          </p>
          <p className="font-mono text-lg font-bold text-gg-accent-text">{t("{gold} vàng", { gold: hud.gold })}</p>
        </div>

        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {ITEM_IDS.map((id, index) => {
            const Icon = ICONS[id];
            const owned = hud.items.includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  className="gg-tool gg-wind-item"
                  aria-pressed={owned}
                  disabled={owned || hud.gold < ITEMS[id].price}
                  onClick={() => onBuy(id)}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                  <span className="font-display text-base font-bold">{ITEM_TEXT[id].name}</span>
                  <span className="text-xs text-gg-muted">{ITEM_TEXT[id].detail}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 font-mono text-sm font-bold">
                    {owned ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                    {owned ? t("Đã mua") : t("{gold} vàng", { gold: ITEMS[id].price })}
                  </span>
                  <kbd className="text-[10px] text-gg-muted">{index + 1}</kbd>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex justify-center">
          <button ref={continueRef} type="button" className="gg-btn-primary px-8 py-2.5" onClick={onContinue}>
            <Play className="h-4 w-4" />
            {intermission ? t("Đợt tiếp theo") : t("Chơi tiếp")}
          </button>
        </div>
      </div>
    </div>
  );
}
