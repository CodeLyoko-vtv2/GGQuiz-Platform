// Bài trên tay: xòe hình quạt, mỗi lá có nút nghe phát âm và phóng to.
import { Link2, Maximize2, Volume2 } from "lucide-react";
import { keepFocus } from "../bangbang/controls";
import { speakText } from "../../../utils/speech";
import { stripTags } from "../../../domain/answerText";
import { t } from "../../../i18n";

const speak = ({ text, lang }) => speakText(stripTags(text), { lang: lang || "auto" }).catch(() => {});

export default function DuelHand({ view, label, shortLabel, wrongUid, onPlay, onZoom }) {
  return (
    <div className="gg-duel-hand" style={{ "--count": view.hand.length }} aria-label={t("Bài trên tay bạn")} role="group">
      {view.hand.map((card, index) => {
        const { own } = card.word;
        const locked = view.locked.includes(card.uid);
        return (
          <div
            key={card.uid}
            className="gg-duel-card"
            style={{ "--offset": index - (view.hand.length - 1) / 2 }}
            data-locked={locked || undefined}
            data-eye={view.eyeUid === card.uid || undefined}
            data-revealed={view.revealed === card.uid || undefined}
            data-wrong={wrongUid === card.uid || undefined}
          >
            <button type="button" className="gg-duel-card__face" onMouseDown={keepFocus} onClick={() => onPlay(card.uid)} aria-disabled={locked}>
              <span className="gg-duel-card__head">
                <span className="truncate" title={label}>
                  {shortLabel}
                </span>
                {index < 10 ? <kbd>{(index + 1) % 10}</kbd> : null}
              </span>
              <span className="gg-duel-card__text" data-long={own.text.length > 40 || undefined} lang={own.lang === "auto" ? undefined : own.lang}>
                {own.text}
              </span>
              {locked ? (
                <span className="gg-duel-card__chain">
                  <Link2 className="h-6 w-6" aria-hidden="true" />
                  {t("Bị xiềng")}
                </span>
              ) : null}
            </button>
            <span className="gg-duel-card__tools">
              <button type="button" className="gg-tool" onMouseDown={keepFocus} onClick={() => speak(own)} aria-label={t("Nghe phát âm {term}", { term: own.text })} title={t("Nghe phát âm")}>
                <Volume2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="gg-tool"
                onMouseDown={keepFocus}
                onClick={() => onZoom({ label, text: own.text, lang: own.lang, speakable: true })}
                aria-label={t("Phóng to: {text}", { text: own.text })}
                title={t("Phóng to")}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </span>
          </div>
        );
      })}
    </div>
  );
}
