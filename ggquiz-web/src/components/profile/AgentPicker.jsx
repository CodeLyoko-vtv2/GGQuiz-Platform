import { useState } from "react";
import { Check, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../../api/client";
import { AGENTS_CATALOG, agentImage, isAgentUnlocked } from "../../domain/agents";
import { rankById } from "../../domain/ranks";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";

/** Tám agent; agent chưa đủ hạng thì mờ, có ổ khóa. Bấm agent đã mở là trang bị ngay. */
function AgentPicker({ user, onEquip }) {
  // Agent vừa trang bị: chạy chớp khóa mục tiêu quanh thẻ
  const [flash, setFlash] = useState("");
  const [busy, setBusy] = useState("");

  const equip = async (agent) => {
    if (busy || agent.id === user?.selectedAgent) return;
    setBusy(agent.id);
    try {
      await onEquip(agent.id);
      setFlash(agent.id);
      playFx("lockin");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy("");
    }
  };

  return (
    <div>
      <p className="mb-2 text-xs font-bold tracking-wide text-gg-muted uppercase">{t("Agent đại diện")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {AGENTS_CATALOG.map((agent) => {
          const open = isAgentUnlocked(agent, user?.rankTier);
          const active = agent.id === user?.selectedAgent;
          const rank = t(rankById(agent.tier).name);
          return (
            <button
              key={agent.id}
              type="button"
              disabled={!open || Boolean(busy)}
              aria-pressed={active}
              onClick={() => equip(agent)}
              onAnimationEnd={() => setFlash("")}
              data-flash={flash === agent.id ? "" : undefined}
              data-locked={open ? undefined : ""}
              data-rank={agent.tier}
              className="gg-agent-card"
            >
              <img src={agentImage(agent.id)} alt="" loading="lazy" draggable={false} />
              <span className="gg-agent-card__name">{agent.name}</span>
              <span className="gg-agent-card__tag">
                {open ? (
                  active ? (
                    <>
                      <Check className="h-3 w-3" /> {t("Đang dùng")}
                    </>
                  ) : (
                    t(agent.element)
                  )
                ) : (
                  <>
                    <Lock className="h-3 w-3 shrink-0" /> {t("Mở khóa ở Rank {rank}", { rank })}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default AgentPicker;
