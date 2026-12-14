// Túi đồ: mảnh chìa khóa, trứng, máy ấp và các rương chưa mở.
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { openChest } from "../../api/economyApi";
import { featureErrorMessage } from "../../api/featureError";
import { companionArt } from "../../domain/companions";
import { CHEST_INFO, ITEM_ART } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { playFx } from "../../utils/fxSounds";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import CompanionArt from "../companion/CompanionArt";
import Coin from "../rewards/Coin";
import StudyDialog from "../studyset/StudyDialog";

const SHAKE_MS = 950;
const number = (value) => value.toLocaleString(intlLocale());
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function RewardList({ reward }) {
  return (
    <ul className="gg-loot mt-3 space-y-2">
      {reward.companion ? (
        <li className="flex items-center justify-center gap-3">
          <CompanionArt art={companionArt(reward.companion)} className="h-24 w-32" />
          <span className="text-left">
            <span className="block text-sm font-bold text-gg-text">{reward.companion.name}</span>
            <span className="block text-xs text-gg-muted">
              {reward.companion.duplicate
                ? t("Bạn đã có trợ thủ này nên nhận bù.")
                : t("Trợ thủ mới đã được mở khóa!")}
            </span>
          </span>
        </li>
      ) : null}
      {[
        { key: "coin", value: (reward.coin || 0) + (reward.compensation?.coin || 0), icon: <Coin className="h-7 w-7" />, name: "GGCoin" },
        {
          key: "shards",
          value: (reward.shards || 0) + (reward.compensation?.shards || 0),
          icon: <img src={ITEM_ART.shard} alt="" className="h-9 w-9 object-contain" />,
          name: t("Mảnh Chìa Khóa"),
        },
        {
          key: "eggs",
          value: reward.eggs || 0,
          icon: <img src={ITEM_ART.egg} alt="" className="h-9 w-9 object-contain" />,
          name: t("Trứng Trợ Thủ"),
        },
      ]
        .filter((row) => row.value > 0)
        .map((row) => (
          <li key={row.key} className="flex items-center justify-center gap-2 text-base font-bold text-gg-text">
            {row.icon} +{number(row.value)} {row.name}
          </li>
        ))}
    </ul>
  );
}

/** Mở một rương: rung, rồi hiện quà. `onDone` đóng màn mở rương. */
export function ChestOpening({ chest, onOpened, onDone }) {
  const [reward, setReward] = useState(null);
  const started = useRef(false);
  const info = CHEST_INFO[chest.kind];

  useEffect(() => {
    // StrictMode chạy effect hai lần: mỗi rương chỉ mở một lần
    if (started.current) return;
    started.current = true;
    playFx("chestshake");
    Promise.all([openChest(chest.id), wait(SHAKE_MS)])
      .then(([result]) => {
        setReward(result.loot);
        playFx("reward");
        onOpened(result.overview);
      })
      .catch((failure) => {
        toast.error(featureErrorMessage(failure));
        onDone();
      });
  }, [chest.id, onOpened, onDone]);

  return (
    <div className="text-center" aria-live="polite">
      <div className={`gg-lootchest ${reward ? "gg-lootchest--open" : "gg-lootchest--shaking"}`}>
        <span className="gg-lootchest__glow" aria-hidden="true" />
        <img src={info.art} alt={t(info.name)} />
      </div>
      {reward ? (
        <>
          <RewardList reward={reward} />
          <button type="button" onClick={onDone} className="gg-btn-primary mt-4 px-8 py-2.5 text-sm font-bold">
            {t("Nhận")}
          </button>
        </>
      ) : (
        <p className="mt-2 text-sm font-semibold text-gg-muted">{t("Đang mở rương...")}</p>
      )}
    </div>
  );
}

/** `initialChest`: mở ngay một rương (vừa nhận khi điểm danh). */
function InventoryDialog({ initialChest = null, onClose, onHatch }) {
  const { data, error, reload, apply } = useEconomy();
  const [opening, setOpening] = useState(initialChest);
  const [done] = useState(() => () => setOpening(null));

  const items = data
    ? [
        { id: "shard", art: ITEM_ART.shard, name: t("Mảnh Chìa Khóa"), count: data.keyShards },
        { id: "egg", art: ITEM_ART.egg, name: t("Trứng Trợ Thủ"), count: data.companionEggs },
        { id: "incubator", art: ITEM_ART.incubator, name: t("Máy Ấp Trứng"), count: data.incubators },
      ]
    : [];

  return (
    <StudyDialog title={opening ? t(CHEST_INFO[opening.kind].name) : t("Túi đồ")} onClose={onClose}>
      {opening ? (
        <ChestOpening key={opening.id} chest={opening} onOpened={apply} onDone={done} />
      ) : !data ? (
        error ? (
          <div className="space-y-2 text-center">
            <p className="text-sm text-(--gg-danger-text)">{error}</p>
            <button type="button" onClick={reload} className="gg-btn px-4 py-2 text-sm">
              {t("Thử lại")}
            </button>
          </div>
        ) : (
          <ThematicLoader size="section" />
        )
      ) : (
        <div className="space-y-5">
          <ul className="grid grid-cols-3 gap-2">
            {items.map((item) => (
              <li key={item.id} className="border border-gg-border p-2 text-center">
                <img src={item.art} alt="" className="mx-auto h-14 w-14 object-contain" />
                <p className="mt-1 text-xs text-gg-muted">{item.name}</p>
                <p className="font-mono text-base font-black text-gg-text">×{number(item.count)}</p>
              </li>
            ))}
          </ul>
          {data.companionEggs > 0 && data.incubators > 0 && onHatch ? (
            <button type="button" onClick={onHatch} className="gg-btn-primary w-full px-4 py-2.5 text-sm font-bold">
              {t("Đến lò ấp trứng")}
            </button>
          ) : null}

          <div>
            <p className="text-sm font-bold text-gg-text">{t("Rương chưa mở")}</p>
            {data.chests.length ? (
              <ul className="mt-2 space-y-2">
                {data.chests.map((chest) => {
                  const info = CHEST_INFO[chest.kind];
                  if (!info) return null;
                  return (
                    <li key={chest.id} className="flex items-center gap-3 border border-gg-border p-2">
                      <img src={info.art} alt="" className="h-14 w-14 object-contain" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-gg-text">{t(info.name)}</span>
                        <span className="block text-xs text-gg-muted">{t(info.hint)}</span>
                      </span>
                      <button type="button" onClick={() => setOpening(chest)} className="gg-btn-primary px-4 py-2 text-sm font-bold">
                        {t("Mở")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="gg-empty mt-2 p-4 text-center text-sm text-gg-muted">
                {t("Chưa có rương nào. Điểm danh liên tiếp để nhận rương.")}
              </p>
            )}
          </div>
        </div>
      )}
    </StudyDialog>
  );
}

export default InventoryDialog;
