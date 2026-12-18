import { useState } from "react";
import { Flag, GraduationCap, Keyboard, Lightbulb, Mic, Send, Square, Volume2, X } from "lucide-react";
import { useCompanions } from "../../context/CompanionContext";
import { LANGUAGE_NAMES } from "../../domain/roleplay";
import { t } from "../../i18n";
import VoiceWave from "../ai/VoiceWave";

/** 2–3 hướng trả lời cho câu Siêu thú vừa hỏi. */
function Hints({ talk, hints, onPick }) {
  return (
    <ul className="gg-rp-hints">
      {hints.map((hint, index) => (
        <li key={index} className="flex items-start gap-2">
          <button type="button" onClick={() => talk.speakLine(`hint-${index}`, hint.text)} aria-pressed={talk.playingId === `hint-${index}`} aria-label={t("Nghe câu gợi ý")} className="gg-tool p-1.5">
            <Volume2 className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onPick(hint.text)} className="min-w-0 flex-1 text-left" title={t("Đưa vào ô nhập")}>
            <span className="block text-sm font-semibold break-words text-gg-text">{hint.text}</span>
            {hint.reading ? <span className="block font-mono text-xs break-words text-gg-muted">{hint.reading}</span> : null}
            <span className="block text-xs break-words text-gg-muted">{hint.meaning}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Notice({ talk }) {
  const { openHub } = useCompanions();
  const { notice } = talk;
  if (!notice) return null;
  return (
    <div className="gg-rp-notice" role="alert">
      <p className="min-w-0 flex-1 text-sm">{notice.text}</p>
      {notice.suggestKeyboard ? (
        <button type="button" onClick={() => talk.showKeyboard(true)} className="gg-btn px-3 py-1 text-xs">
          {t("Chuyển sang bàn phím")}
        </button>
      ) : null}
      {notice.code === "COMPANION_QUOTA" || notice.code === "COMPANION_SLEEP" ? (
        <button type="button" onClick={() => openHub()} className="gg-btn px-3 py-1 text-xs">
          {t("Nâng cấp Siêu thú")}
        </button>
      ) : null}
      <button type="button" onClick={talk.dismissNotice} aria-label={t("Đóng")} className="gg-tool p-1">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ControlDock({ talk, onFinish }) {
  const { session, busy, listening, keyboard, askMode, draft } = talk;
  // Gợi ý đang mở cho lượt nào; sang lượt mới thì tự đóng
  const [hintsAt, setHintsAt] = useState(-1);
  const lastTutor = [...session.turns].reverse().find((turn) => turn.role === "tutor");
  const hints = lastTutor?.hints || [];
  const showHints = hintsAt === session.turns.length && hints.length > 0 && !askMode;
  const full = session.spoken >= session.maxTurns && !askMode;
  const done = session.spoken >= session.targetTurns || lastTutor?.done;
  const disabled = Boolean(busy) || full;

  const toggleHints = () => {
    if (showHints) {
      setHintsAt(-1);
      return;
    }
    talk.markHint();
    setHintsAt(session.turns.length);
  };

  const pickHint = (text) => {
    talk.showKeyboard(true);
    talk.type(text);
    setHintsAt(-1);
  };

  const submit = (event) => {
    event.preventDefault();
    talk.send(draft);
  };

  return (
    <div className="gg-rp-dock">
      {done ? (
        <div className="gg-rp-done">
          <p className="min-w-0 flex-1 text-sm font-semibold">{t("Tình huống đã hoàn thành. Xem đánh giá của bạn nhé!")}</p>
          <button type="button" onClick={onFinish} disabled={Boolean(busy)} className="gg-btn-primary px-4 py-2 text-sm disabled:opacity-50">
            {t("Kết thúc & Tổng kết")}
          </button>
        </div>
      ) : null}
      <Notice talk={talk} />
      {showHints ? <Hints talk={talk} hints={hints} onPick={pickHint} /> : null}
      {askMode ? (
        <p className="text-center text-xs font-bold text-gg-accent-2-text">
          {t("Đang hỏi gia sư bằng {language}", { language: t(LANGUAGE_NAMES[session.explainLanguage]) })}
        </p>
      ) : null}
      {talk.micLanguages.length > 1 && !keyboard ? (
        <div className="flex justify-center gap-1" role="group" aria-label={t("Ngôn ngữ bạn nói")}>
          {talk.micLanguages.map((code) => (
            <button key={code} type="button" data-active={talk.micLanguage === code || undefined} aria-pressed={talk.micLanguage === code} onClick={() => talk.setMicLanguage(code)} className="gg-seg px-3 py-1 text-xs">
              {t(LANGUAGE_NAMES[code])}
            </button>
          ))}
        </div>
      ) : null}

      {listening ? (
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-sm break-words text-gg-text">{draft || t("Hãy nói...")}</p>
          <div className="flex w-28 shrink-0">
            <VoiceWave getLevel={talk.getLevel} />
          </div>
          <button type="button" onClick={talk.cancelMic} className="gg-tool px-2.5 py-1.5 text-xs font-bold">
            {t("Hủy")}
          </button>
        </div>
      ) : null}

      {keyboard ? (
        <form onSubmit={submit} className="flex items-end gap-2">
          <textarea
            value={draft}
            rows={2}
            maxLength={600}
            disabled={full}
            onChange={(event) => talk.type(event.target.value)}
            onKeyDown={(event) => {
              // Đang gõ bộ gõ (tiếng Nhật, Hàn...) thì Enter là chọn chữ
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
            }}
            placeholder={askMode ? t("Hỏi gia sư bất cứ điều gì...") : t("Gõ câu trả lời của bạn...")}
            aria-label={askMode ? t("Câu hỏi cho gia sư") : t("Câu trả lời của bạn")}
            className="gg-rp-input"
          />
          <button type="submit" disabled={disabled || !draft.trim()} aria-label={t("Gửi")} className="gg-btn-primary h-11 w-11 shrink-0 disabled:opacity-50">
            <Send className="h-5 w-5" />
          </button>
        </form>
      ) : null}

      <div className="gg-rp-controls">
        <button type="button" onClick={toggleHints} disabled={disabled || askMode || !hints.length} aria-pressed={showHints} className="gg-rp-control">
          <span className="gg-tool h-10 w-10">
            <Lightbulb className="h-5 w-5" />
          </span>
          {t("Gợi ý câu trả lời")}
        </button>
        <button type="button" onClick={talk.toggleAsk} disabled={Boolean(busy)} aria-pressed={askMode} className="gg-rp-control">
          <span className="gg-tool h-10 w-10" data-on={askMode || undefined}>
            <GraduationCap className="h-5 w-5" />
          </span>
          {t("Hỏi nhanh gia sư")}
        </button>
        {keyboard ? (
          <span />
        ) : (
          <button type="button" onClick={talk.toggleMic} disabled={disabled} data-listening={listening || undefined} aria-label={listening ? t("Nói xong, gửi đi") : t("Bấm để nói")} className="gg-rp-mic">
            {listening ? <Square className="h-7 w-7" /> : <Mic className="h-9 w-9" />}
          </button>
        )}
        <button type="button" onClick={() => talk.showKeyboard(!keyboard)} aria-pressed={keyboard} className="gg-rp-control">
          <span className="gg-tool h-10 w-10" data-on={keyboard || undefined}>
            {keyboard ? <Mic className="h-5 w-5" /> : <Keyboard className="h-5 w-5" />}
          </span>
          {keyboard ? t("Dùng micro") : t("Bàn phím")}
        </button>
        <button type="button" onClick={onFinish} disabled={Boolean(busy)} className="gg-rp-control">
          <span className="gg-tool h-10 w-10">
            <Flag className="h-5 w-5" />
          </span>
          {t("Kết thúc")}
        </button>
      </div>
    </div>
  );
}

export default ControlDock;
