import { useEffect, useRef, useState } from "react";
import { GraduationCap, Languages, Volume2 } from "lucide-react";
import { SPEECH_RATES } from "../../domain/roleplay";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import CorrectionCard from "./CorrectionCard";

/** Lời Siêu thú (phụ đề) với nghe lại, tốc độ đọc và bản dịch ẩn sẵn. */
function TutorLine({ talk, turn, index, name }) {
  const { session } = talk;
  const { voice } = session;
  const [shown, setShown] = useState(Boolean(voice.bilingual));
  const canTranslate = turn.translation && (voice.bilingual || session.explainLanguage !== voice.reply);
  const playing = talk.playingId === `turn-${index}`;

  return (
    <div className="gg-rp-line gg-rp-line--tutor">
      <p className="gg-rp-line__name">{name}</p>
      <p lang={voice.reply} className="text-base font-semibold break-words text-gg-text">
        {turn.text}
      </p>
      {shown && canTranslate ? <p className="text-sm break-words text-gg-muted">{turn.translation}</p> : null}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <button type="button" onClick={() => talk.speakAt(index)} aria-pressed={playing} className="gg-tool gap-1.5 px-2.5 py-1.5 text-xs font-bold">
          <Volume2 className="h-4 w-4" /> {t("Nghe lại")}
        </button>
        <span className="gg-rp-rates" role="group" aria-label={t("Tốc độ đọc")}>
          {SPEECH_RATES.map((rate) => (
            <button key={rate} type="button" aria-pressed={talk.rate === rate} onClick={() => talk.speakAt(index, rate)} className="gg-tool px-2 py-1.5 font-mono text-xs">
              {rate}x
            </button>
          ))}
        </span>
        {canTranslate ? (
          <button type="button" aria-pressed={shown} onClick={() => setShown((value) => !value)} className="gg-tool gap-1.5 px-2.5 py-1.5 text-xs font-bold">
            <Languages className="h-4 w-4" />
            {voice.bilingual || session.explainLanguage === "vi" ? t("Dịch sang tiếng Việt") : t("Dịch")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** Câu hỏi nhanh ngoài vai và lời giải của gia sư. */
function AsideLine({ talk, turn, index }) {
  return (
    <div className="gg-rp-aside">
      <p className="flex items-center gap-1.5 text-xs font-bold text-gg-accent-2-text uppercase">
        <GraduationCap className="h-4 w-4" /> {t("Hỏi nhanh gia sư")}
      </p>
      <p className="text-sm font-semibold break-words text-gg-text">{turn.question}</p>
      <p className="text-sm break-words whitespace-pre-wrap text-gg-text">{turn.answer}</p>
      {turn.backToRole ? <p className="text-sm break-words text-gg-muted italic">{turn.backToRole}</p> : null}
      <button type="button" onClick={() => talk.speakAt(index)} aria-pressed={talk.playingId === `turn-${index}`} className="gg-tool gap-1.5 px-2.5 py-1.5 text-xs font-bold">
        <Volume2 className="h-4 w-4" /> {t("Nghe lại")}
      </button>
    </div>
  );
}

function Transcript({ talk, name }) {
  const { session, pending, busy } = talk;
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [session.turns.length, pending]);

  return (
    <div className="gg-rp-log" aria-live="polite">
      {session.turns.map((turn, index) => {
        if (turn.role === "tutor") return <TutorLine key={index} talk={talk} turn={turn} index={index} name={name} />;
        if (turn.role === "aside") return <AsideLine key={index} talk={talk} turn={turn} index={index} />;
        return (
          <div key={index} className="gg-rp-line gg-rp-line--me">
            <p className="gg-rp-line__name">{t("Bạn")}</p>
            <p className="text-base break-words text-gg-text">{turn.text}</p>
            <CorrectionCard
              analysis={turn.analysis}
              technical={session.track === "it"}
              playing={talk.playingId === `fix-${index}`}
              onSpeak={() => talk.speakLine(`fix-${index}`, turn.analysis.suggestion)}
            />
          </div>
        );
      })}
      {pending ? (
        <div className="gg-rp-line gg-rp-line--me" data-pending>
          <p className="gg-rp-line__name">{pending.aside ? t("Hỏi nhanh gia sư") : t("Bạn")}</p>
          <p className="text-base break-words text-gg-text">{pending.text}</p>
        </div>
      ) : null}
      {busy === "turn" || busy === "aside" ? (
        <p className="flex items-center gap-2 text-sm text-gg-muted">
          <ThematicLoader size="inline" /> {t("Đang suy nghĩ...")}
        </p>
      ) : null}
      <span ref={endRef} />
    </div>
  );
}

export default Transcript;
