import { companionArt } from "../../domain/companions";
import { msg, t } from "../../i18n";
import CompanionArt from "../companion/CompanionArt";
import SoundWave from "./SoundWave";

const STATUS = {
  speaking: msg("Đang nói..."),
  listening: msg("Đang nghe bạn..."),
  thinking: msg("Đang suy nghĩ..."),
  idle: msg("Đến lượt bạn"),
};

/** Siêu thú trong cuộc gọi: hình, vòng sóng khi nói hay nghe, trạng thái và tiến độ. */
function TutorStage({ companion, status, scenario, session, usedCount }) {
  const art = companion ? companionArt(companion) : "bat";
  const turns = Math.min(session.spoken, session.targetTurns);
  return (
    <aside className="gg-rp-stage" data-status={status}>
      <div className="gg-rp-figure">
        <SoundWave active={status === "speaking" || status === "listening"} />
        <CompanionArt
          art={art}
          species={companion?.fusedFrom}
          state={status === "thinking" ? "busy" : status === "speaking" ? "tap" : "idle"}
          open={status === "speaking"}
          className="gg-rp-figure__art"
        />
      </div>
      <div className="min-w-0 space-y-1.5 md:w-full md:text-center">
        <p className="truncate font-display text-base font-bold text-gg-text uppercase">{companion?.name}</p>
        <p className="gg-rp-status" role="status">
          {t(STATUS[status])}
        </p>
        <p className="truncate text-xs text-gg-muted">{scenario}</p>
        <div className="md:mx-auto md:max-w-52">
          <p className="flex justify-between text-xs font-semibold text-gg-muted">
            <span>{t("Lượt nói")}</span>
            <span className="font-mono">
              {turns}/{session.targetTurns}
            </span>
          </p>
          <div className="gg-quota">
            <span style={{ width: `${(turns / session.targetTurns) * 100}%` }} />
          </div>
        </div>
        {session.deck ? (
          <p className="text-xs font-semibold text-gg-muted">
            {t("Đã dùng {used}/{total} từ trong bộ thẻ", { used: usedCount, total: session.deck.terms.length })}
          </p>
        ) : null}
      </div>
    </aside>
  );
}

export default TutorStage;
