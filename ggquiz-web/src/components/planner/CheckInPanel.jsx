// Điểm danh hằng ngày trên Đồng hồ thời không: +GGCoin, chuỗi ngày, rương mốc, rương sinh nhật.
import { useState } from "react";
import toast from "react-hot-toast";
import { Check } from "lucide-react";
import { checkIn as sendCheckIn } from "../../api/economyApi";
import { featureErrorMessage } from "../../api/featureError";
import { useCompanions } from "../../context/CompanionContext";
import { CHEST_INFO, STREAK_MILESTONES } from "../../domain/shop";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import ChestOddsDialog from "../shop/ChestOdds";
import Fireworks from "../shop/Fireworks";
import InventoryDialog from "../shop/InventoryDialog";

const FIREWORKS_MS = 4200;

function CheckInPanel({ economy }) {
  const { data, error, reload, apply } = economy;
  const { openHub } = useCompanions();
  const [busy, setBusy] = useState(false);
  const [bag, setBag] = useState(null); // null = đóng; { chest } = mở túi đồ
  const [fireworks, setFireworks] = useState(false);
  const [odds, setOdds] = useState(null); // null = đóng; loại rương đang xem tỉ lệ rơi
  const info = data?.checkIn;

  const checkIn = async () => {
    setBusy(true);
    try {
      const { result, overview } = await sendCheckIn();
      apply(overview);
      toast.success(t("Điểm danh thành công: +{coin} GGCoin", { coin: result.coin }));
      if (result.birthday) {
        setFireworks(true);
        playFx("fireworks");
        window.setTimeout(() => setFireworks(false), FIREWORKS_MS);
      } else {
        playFx("coin");
      }
      // Vừa được rương thì mở túi đồ ngay ở rương đó (rương sinh nhật trước)
      const chest = result.chests.find((item) => item.kind === "birthday") || result.chests[0];
      if (chest) window.setTimeout(() => setBag({ chest }), result.birthday ? 1600 : 500);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gg-planner-panel p-3" data-tour="checkin">
      <p className="mb-2 font-display text-xs font-bold tracking-[0.12em] text-gg-muted uppercase">{t("Điểm danh")}</p>
      {!info ? (
        error ? (
          <button type="button" onClick={reload} className="gg-btn w-full justify-center px-3 py-2 text-xs">
            {t("Không tải được. Thử lại")}
          </button>
        ) : (
          <p className="text-xs text-gg-muted">{t("Đang tải...")}</p>
        )
      ) : (
        <>
          {info.checkedToday ? (
            <p className="gg-checkin-done">
              <Check className="h-4 w-4" strokeWidth={3} /> {t("Đã điểm danh hôm nay")}
            </p>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={checkIn}
              className="gg-btn-primary w-full justify-center px-3 py-2.5 text-sm disabled:opacity-60"
            >
              {t("Điểm danh hôm nay")} (+{info.dailyCoin})
            </button>
          )}
          <p className="mt-2 text-xs font-semibold text-gg-text">{t("Chuỗi: {count} ngày", { count: info.streak })}</p>
          <div className="mt-1.5 flex justify-between gap-1">
            {STREAK_MILESTONES.map((mark) => {
              const reached = info.cycleDay >= mark.day;
              const chest = CHEST_INFO[mark.chest];
              return (
                <button
                  type="button"
                  key={mark.day}
                  onClick={() => setOdds(mark.chest)}
                  title={`${t(chest.name)}: ${t(chest.hint)}`}
                  aria-label={t("Xem tỉ lệ rơi của {chest}", { chest: t(chest.name) })}
                  className={`flex flex-1 flex-col items-center border p-1 transition-colors hover:border-gg-accent ${
                    reached ? "border-gg-accent bg-gg-accent/10" : "border-gg-border"
                  }`}
                >
                  <img src={chest.art} alt={t(chest.name)} className={`h-9 w-9 object-contain ${reached ? "" : "opacity-60"}`} />
                  <span className="font-mono text-[10px] text-gg-muted">
                    {Math.min(info.cycleDay, mark.day)}/{mark.day}
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setBag({ chest: null })} className="gg-btn mt-2 w-full justify-center px-3 py-2 text-xs">
            {t("Túi đồ")}
            {data.chests.length ? (
              <span className="rounded-full bg-gg-accent px-1.5 font-mono text-[10px] text-gg-on-accent">
                {data.chests.length}
              </span>
            ) : null}
          </button>
        </>
      )}

      {fireworks ? <Fireworks /> : null}
      {odds ? <ChestOddsDialog odds={info?.chestOdds} focus={odds} onClose={() => setOdds(null)} /> : null}
      {bag ? (
        <InventoryDialog
          initialChest={bag.chest}
          onClose={() => setBag(null)}
          onHatch={() => {
            setBag(null);
            openHub("hatch");
          }}
        />
      ) : null}
    </div>
  );
}

export default CheckInPanel;
