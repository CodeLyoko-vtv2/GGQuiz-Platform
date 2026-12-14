import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";
import { markRankSeen } from "../../api/progressApi";
import { useUserSettings } from "../../context/UserSettingsContext";
import { AGENTS_CATALOG, agentImage } from "../../domain/agents";
import { RANKS, rankById, rankIndex, rankMedal } from "../../domain/ranks";
import { RANK_UP_COIN } from "../../domain/rewards";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import Coin from "./Coin";

/** Hộp chúc mừng lên hạng: huy chương xoay, agent vừa mở khóa và GGCoin thưởng. */
function RankUpModal({ from, to, onClose }) {
  const { persist, applyUser } = useUserSettings();
  const [busy, setBusy] = useState("");
  const rank = rankById(to);
  const unlocked = AGENTS_CATALOG.filter(
    (agent) => rankIndex(agent.tier) > rankIndex(from) && rankIndex(agent.tier) <= rankIndex(to)
  );
  const bonus = RANKS.slice(rankIndex(from) + 1, rankIndex(to) + 1).reduce(
    (sum, item) => sum + RANK_UP_COIN * rankIndex(item.id),
    0
  );

  useEffect(() => {
    playFx("rankup");
  }, []);

  const close = async () => {
    onClose();
    applyUser({ seenRankTier: to });
    // Không lưu được thì lần sau hiện lại, không làm phiền người dùng lúc này
    markRankSeen().catch(() => {});
  };

  const equip = async (agent) => {
    setBusy(agent.id);
    try {
      await persist({ selectedAgent: agent.id });
      playFx("lockin");
      await close();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setBusy("");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-rankup-title"
        data-rank={rank.id}
        className="gg-dialog gg-rankup max-h-[92vh] w-full max-w-md overflow-y-auto px-6 py-6 text-center"
      >
        <p className="font-display text-sm font-bold tracking-[0.3em] text-gg-muted uppercase">{t("Thăng hạng")}</p>
        <div className="gg-rankup__stage">
          <span className="gg-rankup__rays" aria-hidden="true" />
          <img src={rankMedal(rank.id)} alt="" className="gg-rankup__medal" />
        </div>
        <h2 id="gg-rankup-title" className="gg-rankup__name font-display text-4xl font-bold uppercase">
          {t(rank.name)}
        </h2>
        {bonus ? (
          <p className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-gg-text">
            <Coin /> {t("Thưởng thăng hạng: +{bonus} GGCoin", { bonus })}
          </p>
        ) : null}
        {unlocked.length ? (
          <div className="mt-4">
            <p className="text-xs font-bold tracking-wide text-gg-muted uppercase">{t("Mở khóa agent mới")}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              {unlocked.map((agent) => (
                <button
                  key={agent.id}
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => equip(agent)}
                  className="gg-rankup__agent"
                >
                  <img src={agentImage(agent.id)} alt="" />
                  <span className="text-sm font-bold text-gg-text">{agent.name}</span>
                  <span className="text-xs font-semibold text-gg-accent">{t("Trang bị ngay")}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <button type="button" onClick={close} autoFocus className="gg-btn-primary mt-6 px-8 py-2.5 text-sm">
          {t("Tuyệt vời")}
        </button>
      </div>
    </div>,
    document.body
  );
}

export default RankUpModal;
