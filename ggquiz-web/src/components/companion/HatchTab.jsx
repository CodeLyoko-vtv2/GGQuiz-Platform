// Thẻ "Ấp Trứng" trong bảng Siêu thú. Vòng ấp (backend domain/incubation.js): đặt trứng vào một máy ấp còn
// lượt → mỗi ngày chăm sóc một lần (tốn GGCoin) → chăm đủ số ngày thì nở. Bỏ bê 2 ngày liền thì trứng hỏng,
// mỗi máy ấp chỉ dùng được vài lần rồi hỏng. "Ngày" tính theo giờ Việt Nam, giống điểm danh.
// Ngày có phiên học hợp lệ được đóng băng (không tính là bỏ bê); Bùa Đóng Băng Trứng tự cứu trứng sắp hỏng
// (1 lần mỗi tuần); trứng vẫn hỏng thì được hoàn 20% GGCoin đã chăm.
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { HeartHandshake, Skull, Snowflake, Sparkles, Trash2 } from "lucide-react";
import { careEgg, discardEgg, hatchEgg, startIncubation } from "../../api/economyApi";
import { featureErrorMessage } from "../../api/featureError";
import { CHARM_INFO, EGG_INFO, EGG_ORDER, ITEM_ART, eggCount } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { playFx } from "../../utils/fxSounds";
import { toWall } from "../../utils/zonedTime";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Coin from "../rewards/Coin";
import CharmArt from "../shop/CharmArt";
import EggArt from "../shop/EggArt";
import { RewardList } from "../shop/InventoryDialog";

// Khớp với tiếng "hatch" trong utils/fxSounds.js và hoạt ảnh trong styles/shop.css
const HATCH_MS = 2400;
const GAME_ZONE = "Asia/Ho_Chi_Minh";
const DAY_MS = 86400000;

/** Mili giây tới hết ngày `dayKey` (giờ Việt Nam), tính từ `now`. */
function msUntilEndOf(dayKey, now) {
  const wall = toWall(now, GAME_ZONE);
  const endOfDay = Date.parse(`${dayKey}T00:00:00Z`) + DAY_MS;
  return Math.max(0, endOfDay - wall.getTime());
}

const clock = (ms) => {
  const total = Math.floor(ms / 1000);
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
};

/** Đồng hồ chạy từng giây (chỉ khi có trứng đang ấp). */
function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return now;
}

function Durability({ usesLeft, total }) {
  return (
    <span className="gg-durability" title={t("Còn {count} lần ấp", { count: usesLeft })}>
      {Array.from({ length: total }, (_, index) => (
        <i key={index} data-on={index < usesLeft || undefined} />
      ))}
      <span className="sr-only">{t("Còn {count} lần ấp", { count: usesLeft })}</span>
    </span>
  );
}

function Progress({ cared, required }) {
  return (
    <span className="gg-careprog" aria-label={t("Đã chăm {cared}/{required} ngày", { cared, required })}>
      {Array.from({ length: required }, (_, index) => (
        <i key={index} data-on={index < cared || undefined} />
      ))}
    </span>
  );
}

/**
 * Một máy ấp: đang trống (chọn trứng để đặt) hoặc đang ấp (chăm sóc / nở). `machine` null là một quả trứng
 * hỏng chờ dọn: máy của nó đã trống và hiện riêng, nên thẻ này không mang số máy hay độ bền.
 */
function Machine({ machine, egg, eggs, today, now, total, busy, frozen, onStart, onCare, onHatch, onDiscard }) {
  const [tier, setTier] = useState(() => EGG_ORDER.find((id) => eggs[id] > 0) || "common");
  const number = (value) => value.toLocaleString(intlLocale());

  return (
    <li
      className="gg-incubator"
      data-state={egg?.status || "idle"}
      data-frozen={(frozen && egg?.status === "incubating") || undefined}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-gg-muted">
        {machine ? (
          <>
            <span className="font-bold text-gg-text">{t("Máy ấp #{id}", { id: machine.id })}</span>
            <Durability usesLeft={machine.usesLeft} total={total} />
          </>
        ) : (
          <span className="font-bold text-(--gg-danger-text)">{t("Trứng hỏng chờ dọn")}</span>
        )}
      </div>
      <div className="gg-incubator__glass">
        <img src={ITEM_ART.incubator} alt="" className="gg-incubator__machine" />
        {egg ? (
          <EggArt tier={egg.tier} className="gg-incubator__egg" glow={egg.status === "ready"} />
        ) : null}
        {egg?.status === "dead" ? <Skull className="gg-incubator__skull" aria-hidden="true" /> : null}
      </div>

      {!egg ? (
        eggCount(eggs) > 0 ? (
          <div className="space-y-2">
            <div className="flex flex-wrap justify-center gap-1" role="radiogroup" aria-label={t("Chọn trứng")}>
              {EGG_ORDER.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={tier === id}
                  disabled={!eggs[id]}
                  onClick={() => setTier(id)}
                  className="gg-tool flex items-center gap-1 px-2 py-1 text-xs font-bold disabled:opacity-40"
                >
                  <EggArt tier={id} className="h-5 w-5" />
                  {t(EGG_INFO[id].name)} ×{eggs[id] || 0}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={busy || !eggs[tier]}
              onClick={() => onStart(machine.id, tier)}
              className="gg-btn-primary w-full px-3 py-2 text-sm font-bold disabled:opacity-60"
            >
              {t("Đặt trứng vào máy")}
            </button>
          </div>
        ) : (
          <p className="text-center text-xs text-gg-muted">{t("Máy đang trống. Mua trứng ở Cửa hàng để bắt đầu ấp.")}</p>
        )
      ) : egg.status === "dead" ? (
        <div className="space-y-2 text-center">
          <p className="text-sm font-bold text-(--gg-danger-text)">{t("Trứng đã hỏng vì bị bỏ bê quá lâu")}</p>
          {egg.refund > 0 ? (
            <p className="text-xs text-gg-muted">
              {t("Đã hoàn {amount} GGCoin (20% số GGCoin đã chăm).", { amount: number(egg.refund) })}
            </p>
          ) : null}
          <button type="button" disabled={busy} onClick={() => onDiscard(egg.id)} className="gg-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold">
            <Trash2 className="h-4 w-4" /> {t("Dọn trứng hỏng")}
          </button>
        </div>
      ) : (
        <div className="space-y-2 text-center">
          <p className="text-sm font-bold text-gg-text">{t(EGG_INFO[egg.tier].name)}</p>
          <Progress cared={egg.cared} required={egg.required} />
          {egg.status === "ready" ? (
            <button type="button" disabled={busy} onClick={() => onHatch(egg.id)} className="gg-btn-primary inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold">
              <Sparkles className="h-4 w-4" /> {t("Nở trứng")}
            </button>
          ) : egg.caredToday ? (
            <p className="text-xs text-gg-muted">
              {t("Đã chăm hôm nay. Lần chăm tiếp mở sau {time}", { time: clock(msUntilEndOf(today, now)) })}
            </p>
          ) : (
            <>
              <button type="button" disabled={busy} onClick={() => onCare(egg.id)} className="gg-btn-primary inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold">
                <HeartHandshake className="h-4 w-4" />
                {t("Chăm sóc trứng")} · <Coin className="h-4 w-4" /> {number(egg.careCost)}
              </button>
              {egg.lastSafeDay ? (
                <p className="gg-incubator__deadline" data-urgent={egg.lastSafeDay === today || undefined}>
                  {t("Hạn chót chăm sóc: còn {time}", { time: clock(msUntilEndOf(egg.lastSafeDay, now)) })}
                </p>
              ) : null}
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** Hôm nay trứng có được đóng băng không, và tình trạng Bùa Đóng Băng Trứng tuần này. */
function ProtectionNote({ hatchery }) {
  const { frozenToday, charms } = hatchery;
  return (
    <div className="gg-frozen-note">
      <Snowflake className="gg-frozen-note__icon mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-0.5">
        <p className="font-semibold">
          {frozenToday
            ? t("Hôm nay bạn đã học: trứng được đóng băng, ngày này không tính là bỏ bê.")
            : t("Hoàn thành một phiên học hoặc bài thi hôm nay để đóng băng trứng nếu quên chăm.")}
        </p>
        <p className="text-gg-muted">
          {charms.usedThisWeek
            ? t("Tuần này đã dùng Bùa Đóng Băng Trứng. Lá tiếp theo dùng được từ thứ Hai tới.")
            : charms.held > 0
              ? t("Còn {count} Bùa Đóng Băng Trứng: sẽ tự dùng nếu một quả trứng sắp hỏng.", { count: charms.held })
              : t("Chưa có Bùa Đóng Băng Trứng. Mua ở Cửa hàng để phòng khi quên chăm.")}
        </p>
      </div>
    </div>
  );
}

function HatchTab({ onHatched, onLeave }) {
  const { data, error, reload, apply } = useEconomy();
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("idle"); // idle | charging | done
  const [reward, setReward] = useState(null);
  const timer = useRef(0);
  const unsettled = useRef(null);
  const hatchery = data?.hatchery;
  const now = useNow(Boolean(hatchery?.incubations.length));

  // Đóng bảng giữa lúc đang nở: trứng đã nở ở máy chủ, nên vẫn cập nhật số dư và Siêu thú
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      unsettled.current?.();
    },
    []
  );

  const act = async (work, sound) => {
    if (busy) return;
    setBusy(true);
    try {
      apply(await work());
      if (sound) playFx(sound);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      reload();
    } finally {
      setBusy(false);
    }
  };

  const hatch = async (id) => {
    if (busy) return;
    setBusy(true);
    setPhase("charging");
    setReward(null);
    try {
      const result = await hatchEgg(id);
      playFx("hatch");
      const settle = () => {
        unsettled.current = null;
        apply(result.overview);
        onHatched();
      };
      unsettled.current = settle;
      timer.current = window.setTimeout(() => {
        setReward(result.loot);
        setPhase("done");
        setBusy(false);
        settle();
      }, HATCH_MS);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      setPhase("idle");
      setBusy(false);
      reload();
    }
  };

  if (!data) {
    return error ? (
      <div className="space-y-2 p-10 text-center">
        <p className="text-sm text-(--gg-danger-text)">{error}</p>
        <button type="button" onClick={reload} className="gg-btn px-4 py-2 text-sm">
          {t("Thử lại")}
        </button>
      </div>
    ) : (
      <div className="p-10">
        <ThematicLoader size="section" />
      </div>
    );
  }

  const today = data.checkIn.today;
  const byMachine = new Map(hatchery.incubations.filter((row) => row.status !== "dead").map((row) => [row.incubatorId, row]));
  // Trứng hỏng không còn chiếm máy, nhưng vẫn hiện để người chơi thấy rồi dọn
  const lost = hatchery.incubations.filter((row) => row.status === "dead");
  const total = data.shop.incubator.uses;
  const running = hatchery.incubations.some((row) => row.status === "incubating");

  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
      <ul className="flex flex-wrap justify-center gap-2">
        {EGG_ORDER.map((tier) => (
          <li key={tier} className="flex items-center gap-2 border border-gg-border px-3 py-1.5 text-sm">
            <EggArt tier={tier} className="h-7 w-7" />
            <span className="text-gg-muted">{t(EGG_INFO[tier].name)}</span>
            <b className="font-mono text-gg-text">×{data.eggs[tier]}</b>
          </li>
        ))}
        <li className="flex items-center gap-2 border border-gg-border px-3 py-1.5 text-sm">
          <img src={ITEM_ART.incubator} alt="" className="h-7 w-7 object-contain" />
          <span className="text-gg-muted">{t("Máy Ấp Trứng")}</span>
          <b className="font-mono text-gg-text">×{hatchery.incubators.length}</b>
        </li>
        <li className="flex items-center gap-2 border border-gg-border px-3 py-1.5 text-sm">
          <CharmArt className="h-7 w-6" />
          <span className="text-gg-muted">{t(CHARM_INFO.name)}</span>
          <b className="font-mono text-gg-text">×{hatchery.charms.held}</b>
        </li>
      </ul>

      <p className="text-center text-xs text-gg-muted">
        {t("Mỗi ngày chăm sóc trứng một lần. Bỏ bê 2 ngày liền thì trứng hỏng (được hoàn 20% GGCoin đã chăm). Mỗi máy ấp dùng được {count} lần.", {
          count: total,
        })}
      </p>

      {running ? <ProtectionNote hatchery={hatchery} /> : null}

      {phase !== "idle" ? (
        <div className="text-center" aria-live="polite">
          <div className="gg-hatch" data-phase={phase} aria-hidden="true">
            <img src={ITEM_ART.incubator} alt="" className="gg-hatch__machine" />
            {phase !== "done" ? <img src={ITEM_ART.egg} alt="" className="gg-hatch__egg" /> : null}
            <span className="gg-hatch__energy" />
            <span className="gg-hatch__flash" />
          </div>
          {reward ? <RewardList reward={reward} /> : null}
          {phase === "charging" ? (
            <p className="text-sm font-bold text-gg-text">{t("Lồng kính đang tích năng lượng...")}</p>
          ) : (
            <button type="button" onClick={() => setPhase("idle")} className="gg-btn-primary mt-3 px-6 py-2 text-sm font-bold">
              {t("Nhận")}
            </button>
          )}
        </div>
      ) : hatchery.incubators.length || lost.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {hatchery.incubators.map((machine) => (
            <Machine
              key={machine.id}
              machine={machine}
              egg={byMachine.get(machine.id)}
              eggs={data.eggs}
              today={today}
              now={now}
              total={total}
              busy={busy}
              frozen={hatchery.frozenToday}
              onStart={(id, tier) => act(() => startIncubation(id, tier), "unlock")}
              onCare={(id) => act(() => careEgg(id), "coin")}
              onHatch={hatch}
              onDiscard={(id) => act(() => discardEgg(id))}
            />
          ))}
          {lost.map((egg) => (
            <Machine
              key={`lost-${egg.id}`}
              machine={null}
              egg={egg}
              eggs={data.eggs}
              today={today}
              now={now}
              total={total}
              busy={busy}
              onDiscard={(id) => act(() => discardEgg(id))}
            />
          ))}
        </ul>
      ) : (
        <p className="gg-empty p-6 text-center text-sm text-gg-muted">{t("Bạn chưa có máy ấp nào còn dùng được.")}</p>
      )}

      <p className="text-center text-sm text-gg-muted">
        <Link to="/shop?tab=eggs" onClick={onLeave} className="font-semibold text-(--gg-accent-text) underline">
          {t("Mua trứng và máy ấp ở Cửa hàng")}
        </Link>
      </p>
    </div>
  );
}

export default HatchTab;
