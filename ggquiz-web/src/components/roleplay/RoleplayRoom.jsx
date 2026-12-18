// Phòng luyện hội thoại toàn màn hình: thiết lập → cuộc gọi → tổng kết.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2, VolumeX, X } from "lucide-react";
import { SCENARIO_NAMES, usedTerms } from "../../domain/roleplay";
import useAudioDucking from "../../hooks/useAudioDucking";
import useVoiceRoleplay from "../../hooks/useVoiceRoleplay";
import { t } from "../../i18n";
import ConfirmModal from "../common/ConfirmModal";
import ControlDock from "./ControlDock";
import SetupScreen from "./SetupScreen";
import SummaryBoard from "./SummaryBoard";
import Transcript from "./Transcript";
import TutorStage from "./TutorStage";

function RoleplayRoom({ companionId, studySetId, onClose }) {
  const talk = useVoiceRoleplay({ companionId, studySetId });
  const { session, result, companion } = talk;
  const [confirming, setConfirming] = useState(false);
  const roomRef = useRef(null);
  useAudioDucking();

  const phase = result ? "summary" : session ? "call" : "setup";
  const scenarioName = session ? t(SCENARIO_NAMES[session.scenarioId]) : "";
  const title = session?.deck ? session.deck.title : session?.customScenario || scenarioName;

  const close = () => {
    // Đang dở cuộc gọi thì hỏi lại: rời đi là không tổng kết, không tính thưởng
    if (phase === "call" && session.spoken > 0) setConfirming(true);
    else onClose();
  };

  const finish = () => {
    if (!session.spoken) onClose();
    else talk.finish();
  };

  const escape = () => {
    if (confirming) return false;
    if (talk.listening) talk.cancelMic();
    else close();
    return true;
  };
  const escapeRef = useRef(escape);
  useEffect(() => {
    escapeRef.current = escape;
  });

  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    roomRef.current?.focus();
    const onKey = (event) => {
      // Bảng Siêu thú mở đè lên phòng thì phím Escape là của nó
      if (event.key !== "Escape" || document.querySelector("[aria-labelledby='gg-hub-title']")) return;
      // Đã xử lý thì chặn lại, để hộp xác nhận vừa mở không nhận đúng phím này và đóng ngay
      if (escapeRef.current()) event.stopPropagation();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  const status = talk.listening ? "listening" : talk.busy ? "thinking" : talk.playingId ? "speaking" : "idle";

  return createPortal(
    <div ref={roomRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="gg-rp-title" className="gg-rp">
      <header className="gg-rp-bar">
        {/* Điện thoại: số lượt nằm dưới tên phòng để tên không bị cắt */}
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-2">
          <h2 id="gg-rp-title" className="min-w-0 truncate text-lg font-bold text-gg-text uppercase sm:flex-1">
            {t("Luyện hội thoại")}
          </h2>
          {companion && phase === "call" && !companion.unlimited ? (
            <span className="font-mono text-xs text-gg-muted">
              {t("{used}/{limit} lượt hôm nay", { used: companion.usage.today, limit: companion.limits.day })}
            </span>
          ) : null}
        </div>
        {phase === "call" ? (
          <button type="button" onClick={talk.toggleVoice} aria-pressed={talk.voiceOn} aria-label={t("Giọng Siêu thú")} title={t("Giọng Siêu thú")} className="gg-tool p-2">
            {talk.voiceOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
        ) : null}
        <button type="button" onClick={close} aria-label={t("Đóng")} className="gg-tool p-2">
          <X className="h-5 w-5" />
        </button>
      </header>

      {phase === "setup" ? <SetupScreen talk={talk} /> : null}
      {phase === "call" ? (
        <div className="gg-rp-call">
          <TutorStage
            companion={companion}
            status={status}
            scenario={title}
            session={session}
            usedCount={session.deck ? usedTerms(session.deck.terms, session.turns) : 0}
          />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <Transcript talk={talk} name={companion?.name} />
            <ControlDock talk={talk} onFinish={finish} />
          </div>
        </div>
      ) : null}
      {phase === "summary" ? (
        <SummaryBoard talk={talk} deckTitle={t("Luyện hội thoại: {title}", { title })} onClose={onClose} />
      ) : null}

      <ConfirmModal
        open={confirming}
        title={t("Rời cuộc gọi?")}
        message={t("Cuộc hội thoại chưa tổng kết sẽ không được tính thưởng.")}
        confirmLabel={t("Rời cuộc gọi")}
        onCancel={() => setConfirming(false)}
        onConfirm={onClose}
      />
    </div>,
    document.body
  );
}

export default RoleplayRoom;
