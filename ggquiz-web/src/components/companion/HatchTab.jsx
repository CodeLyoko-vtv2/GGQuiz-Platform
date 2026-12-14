// Thẻ "Ấp Trứng" trong bảng trợ thủ: 1 Trứng + 1 Máy Ấp → lồng kính tích năng lượng → trợ thủ.
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { hatchEgg } from "../../api/economyApi";
import { featureErrorMessage } from "../../api/featureError";
import { ITEM_ART } from "../../domain/shop";
import useEconomy from "../../hooks/useEconomy";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import { RewardList } from "../shop/InventoryDialog";

// Khớp với tiếng "hatch" trong utils/fxSounds.js và hoạt ảnh trong styles/shop.css
const HATCH_MS = 2400;

function HatchTab({ onHatched, onLeave }) {
  const { data, error, reload, apply } = useEconomy();
  const [phase, setPhase] = useState("idle"); // idle | charging | done
  const [reward, setReward] = useState(null);
  const timer = useRef(0);
  const unsettled = useRef(null);

  // Đóng bảng giữa lúc đang ấp: trứng đã dùng ở máy chủ, nên vẫn cập nhật số dư và trợ thủ
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      unsettled.current?.();
    },
    []
  );

  const hatch = async () => {
    setPhase("charging");
    setReward(null);
    try {
      const result = await hatchEgg();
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
        settle();
      }, HATCH_MS);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      setPhase("idle");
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

  const ready = data.companionEggs > 0 && data.incubators > 0;
  const charging = phase === "charging";

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4 text-center">
      <ul className="mx-auto flex max-w-sm justify-center gap-3">
        {[
          { id: "egg", name: t("Trứng Trợ Thủ"), count: data.companionEggs },
          { id: "incubator", name: t("Máy Ấp Trứng"), count: data.incubators },
        ].map((item) => (
          <li key={item.id} className="flex-1 border border-gg-border p-2">
            <img src={ITEM_ART[item.id]} alt="" className="mx-auto h-16 w-16 object-contain" />
            <p className="text-xs text-gg-muted">{item.name}</p>
            <p className="font-mono text-lg font-black text-gg-text">×{item.count}</p>
          </li>
        ))}
      </ul>

      <div className="gg-hatch" data-phase={phase} aria-hidden="true">
        <img src={ITEM_ART.incubator} alt="" className="gg-hatch__machine" />
        {phase !== "done" ? <img src={ITEM_ART.egg} alt="" className="gg-hatch__egg" /> : null}
        <span className="gg-hatch__energy" />
        <span className="gg-hatch__flash" />
      </div>

      <div aria-live="polite">
        {reward ? <RewardList reward={reward} /> : null}
        {charging ? <p className="text-sm font-bold text-gg-text">{t("Lồng kính đang tích năng lượng...")}</p> : null}
      </div>

      <button
        type="button"
        disabled={!ready || charging}
        onClick={hatch}
        className="gg-btn-primary mt-4 px-8 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
      >
        {t("Bắt đầu ấp trứng")}
      </button>
      {!ready && !charging ? (
        <p className="mt-2 text-sm text-gg-muted">
          {t("Cần 1 Trứng Trợ Thủ (rương 21 ngày) và 1 Máy Ấp Trứng.")}{" "}
          <Link to="/shop?tab=companions" onClick={onLeave} className="font-semibold text-(--gg-accent-text) underline">
            {t("Đến Cửa hàng")}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

export default HatchTab;
