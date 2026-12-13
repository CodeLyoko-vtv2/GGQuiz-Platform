import { Maximize2 } from "lucide-react";
import SpeakButton from "../../SpeakButton";
import { mediaUrl } from "../../../api/client";
import { definitionLabel, definitionName, languageName, speechLang } from "../../../domain/cardLanguages";
import { t } from "../../../i18n";

const textLength = (text) => (text.length <= 14 ? "short" : text.length <= 48 ? "medium" : "long");

/** Tên hiện trên lá và nhãn của nút loa. */
function labelsOf({ role, code, index }, definitionCount) {
  if (role === "term") {
    return { title: languageName(code, t("Thuật ngữ")), speak: t("Phát âm thanh cho thuật ngữ này") };
  }
  return {
    title: definitionName(code, index, definitionCount),
    speak: t("Phát âm thanh: {definitionLabel}", { definitionLabel: definitionLabel(code, index, definitionCount) }),
  };
}

function Artwork({ src, alt, onZoom }) {
  return (
    <div className="gg-hand__art">
      <img src={src} alt={alt} referrerPolicy="no-referrer" draggable="false" />
      <button
        type="button"
        data-zoom-image
        // Bấm chuột không giữ tiêu điểm ở đây, để Space sau đó vẫn xòe / gập bài
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => {
          // Phần còn lại của ảnh vẫn xòe / thu bài; chỉ nút này mở ảnh lớn
          event.stopPropagation();
          onZoom({ src, alt });
        }}
        className="gg-hand__zoom"
        title={t("Xem ảnh lớn")}
        aria-label={t("Xem ảnh lớn")}
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/**
 * Một lá bài. `covered` là lá đang bị lá trên đè: chỉ còn mép và nhãn gáy, không bấm được vào nội dung.
 */
function HandCard({ card, definitionCount, size, place, covered, speaking, onToggle, onZoom }) {
  const { number, text, partOfSpeech, image, code } = card;
  const labels = labelsOf(card, definitionCount);

  return (
    <article
      data-hand-card
      data-hue={number}
      data-covered={covered || undefined}
      data-speaking={speaking || undefined}
      aria-label={labels.title}
      onClick={onToggle}
      className="gg-hand__card"
      style={{
        width: size.cardWidth,
        height: size.cardHeight,
        "--x": `${place.x}px`,
        "--y": `${place.y}px`,
        "--r": `${place.rotate}deg`,
        "--z": place.order,
      }}
    >
      <div className="gg-hand__frame">
        <div className="gg-hand__face" inert={covered}>
          <header className="gg-hand__head">
            <span className="gg-hand__coord">{`// 0${number}`}</span>
            <span className="gg-hand__lang">{labels.title}</span>
          </header>
          {image ? <Artwork src={mediaUrl(image)} alt={text} onZoom={onZoom} /> : null}
          <div className={image ? "gg-hand__plate" : "gg-hand__body"}>
            {image ? null : (
              <span className="gg-hand__mark" aria-hidden="true">
                {number}
              </span>
            )}
            <div className="gg-hand__words">
              <p className="gg-hand__text" data-length={textLength(text)}>
                {text || "—"}
              </p>
              {partOfSpeech ? <span className="gg-hand__pos">{partOfSpeech}</span> : null}
            </div>
            <span data-card-control className="gg-hand__speak">
              <SpeakButton
                text={text}
                lang={speechLang(code)}
                label={labels.speak}
                className="h-8 w-8"
                iconClassName="h-4 w-4"
              />
            </span>
          </div>
        </div>
      </div>
      <span className="gg-hand__tab" aria-hidden="true">
        {labels.title}
      </span>
    </article>
  );
}

export default HandCard;
