import { useRef } from "react";
import { ChevronRight, Mic, Volume2 } from "lucide-react";
import useGameLoop from "../useGameLoop";
import { keepFocus } from "./controls";
import { findVoiceLanguage } from "../../ai/voiceLanguages";
import { t } from "../../../i18n";

/** Vòng radar phình theo âm lượng micro. */
function Radar({ listening, getLevel }) {
  const ref = useRef(null);
  useGameLoop(() => ref.current?.style.setProperty("--level", getLevel() ?? 0), listening);
  return (
    <span ref={ref} className="gg-bang-radar" data-listening={listening} aria-hidden="true">
      <Mic className="h-4 w-4" />
    </span>
  );
}

/**
 * Thanh dưới sân: trạng thái micro, câu đang nghe và mục tiêu đang ngắm.
 * `target`: { prompt, answerNames } hoặc null.
 */
export default function VoiceRadar({ status, getLevel, micLang, micLangs, onMicLang, speaking, heard, hint, target, onNext, onListen }) {
  const listening = status === "listening";
  const micName = micLang ? findVoiceLanguage(micLang).name : "";

  return (
    <div className="gg-card gg-bang-voice">
      <div className="flex items-center gap-2.5">
        <Radar listening={listening} getLevel={getLevel} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-bold tracking-wider text-gg-muted uppercase">
            {speaking
              ? t("Đang phát mẫu, micro tạm nghỉ")
              : listening
                ? t("Đang nghe · {language}", { language: micName })
                : t("Đang mở micro...")}
          </p>
          <p className="truncate text-base font-bold" aria-live="polite">
            {heard || <span className="font-normal text-gg-muted">{t("Hãy nói đáp án của một kẻ địch")}</span>}
          </p>
          {hint && (
            <p key={hint.text} className="gg-bang-hint truncate text-xs font-bold" data-tone={hint.tone} role="status">
              {hint.text}
            </p>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex min-h-8 items-center gap-2">
        {target ? (
          <>
            <p className="min-w-0 flex-1 truncate text-sm">
              <span className="text-gg-muted">{t("Mục tiêu:")} </span>
              <b>{target.prompt || t("(hình ảnh)")}</b>
              <span className="text-gg-accent-text"> → {target.answerNames}</span>
            </p>
            <button type="button" className="gg-tool h-8 gap-1 px-2 text-xs font-bold" onMouseDown={keepFocus} onClick={onListen} title={`${t("Nghe mẫu")} · H`}>
              <Volume2 className="h-4 w-4" />
              <span className="hidden sm:inline">{t("Nghe mẫu")}</span>
            </button>
            <button type="button" className="gg-tool h-8 w-8" onMouseDown={keepFocus} onClick={onNext} aria-label={t("Đổi mục tiêu")} title={`${t("Đổi mục tiêu")} · ← →`}>
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {micLangs.length > 1 ? (
        <div className="mt-1.5 flex flex-wrap gap-1" role="group" aria-label={t("Ngôn ngữ của micro")}>
          {micLangs.map((code) => (
            <button
              key={code}
              type="button"
              className="gg-tool h-7 px-2 text-xs font-bold"
              aria-pressed={code === micLang}
              onMouseDown={keepFocus}
              onClick={() => onMicLang(code)}
            >
              {findVoiceLanguage(code).name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
