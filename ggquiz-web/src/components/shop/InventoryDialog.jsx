// Túi đồ: Chìa khóa, trứng theo bậc, máy ấp và các rương chưa mở.
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { openChest } from "../../api/economyApi";
import { featureErrorMessage } from "../../api/featureError";
import { companionArt } from "../../domain/companions";
import { CHEST_INFO, EGG_INFO, EGG_ORDER, ITEM_ART, eggCount } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { playFx } from "../../utils/fxSounds";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import CompanionArt from "../companion/CompanionArt";
import EggArt from "./EggArt";
import Coin from "../rewards/Coin";
import { ChestOddsTable } from "./ChestOdds";
import StudyDialog from "../studyset/StudyDialog";

const SHAKE_MS = 950;
const number = (value) => value.toLocaleString(intlLocale());
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

/** Phần thưởng của rương (coin, keys, eggs) hoặc kết quả nở trứng (species, kind, ...). */
export function RewardList({ reward }) {
  const hatched = reward.species ? { species: reward.species } : null;
  const eggs = reward.eggs && typeof reward.eggs === "object" ? reward.eggs : {};
  const rows = [
    { key: "coin", value: reward.coin || 0, icon: <Coin className="h-7 w-7" />, name: "GGCoin" },
    {
      key: "keys",
      value: reward.keys || 0,
      icon: <img src={ITEM_ART.key} alt="" className="h-9 w-9 object-contain" />,
      name: t("Chìa khóa"),
    },
    ...EGG_ORDER.map((tier) => ({
      key: `egg-${tier}`,
      value: eggs[tier] || 0,
      icon: <EggArt tier={tier} className="h-9 w-9" />,
      name: t(EGG_INFO[tier].name),
    })),
  ].filter((row) => row.value > 0);

  return (
    <ul className="gg-loot mt-3 space-y-2">
      {hatched ? (
        <li className="flex items-center justify-center gap-3">
          <CompanionArt art={companionArt(hatched)} className="h-24 w-32" />
          <span className="text-left">
            <span className="block text-sm font-bold text-gg-text">{reward.name}</span>
            <span className="block text-xs text-gg-muted">
              {reward.kind === "new"
                ? t("Siêu thú mới: cấp {level}, {stars} sao!", { level: reward.level, stars: reward.stars })
                : reward.kind === "stars"
                  ? t("Đã có Siêu thú này nên được cộng {count} sao.", { count: reward.addStars })
                  : t("Siêu thú này đã đủ sao nên được quy đổi thành GGCoin.")}
            </span>
          </span>
        </li>
      ) : null}
      {rows.map((row) => (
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
        { id: "key", art: <img src={ITEM_ART.key} alt="" className="mx-auto h-14 w-14 object-contain" />, name: t("Chìa khóa"), count: data.gameKeys },
        ...EGG_ORDER.map((tier) => ({
          id: tier,
          art: <EggArt tier={tier} className="mx-auto h-14 w-14" />,
          name: t(EGG_INFO[tier].name),
          count: data.eggs[tier],
        })),
        { id: "incubator", art: <img src={ITEM_ART.incubator} alt="" className="mx-auto h-14 w-14 object-contain" />, name: t("Máy Ấp Trứng"), count: data.incubators },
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
                {item.art}
                <p className="mt-1 text-xs text-gg-muted">{item.name}</p>
                <p className="font-mono text-base font-black text-gg-text">×{number(item.count)}</p>
              </li>
            ))}
          </ul>
          {(eggCount(data.eggs) > 0 || data.hatchery.incubations.length > 0) && onHatch ? (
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
                    <li key={chest.id} className="border border-gg-border p-2">
                      <div className="flex items-center gap-3">
                        <img src={info.art} alt="" className="h-14 w-14 object-contain" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-gg-text">{t(info.name)}</span>
                          <span className="block text-xs text-gg-muted">{t(info.hint)}</span>
                        </span>
                        <button type="button" onClick={() => setOpening(chest)} className="gg-btn-primary px-4 py-2 text-sm font-bold">
                          {t("Mở")}
                        </button>
                      </div>
                      {data.checkIn?.chestOdds?.[chest.kind] ? (
                        <details className="gg-odds-chest mt-2">
                          <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold text-(--gg-accent-text)">
                            {t("Tỉ lệ rơi")}
                          </summary>
                          <div className="mt-1">
                            <ChestOddsTable odds={data.checkIn.chestOdds[chest.kind]} />
                          </div>
                        </details>
                      ) : null}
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
