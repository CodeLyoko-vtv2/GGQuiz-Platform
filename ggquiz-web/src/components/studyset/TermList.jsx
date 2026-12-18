import SpeakButton from "../SpeakButton";
import CardDefinitions from "./CardDefinitions";
import { definitionImagesOf, definitionsOf, languageName, speechLang } from "../../domain/cardLanguages";
import { mediaUrl } from "../../api/client";
import { t } from "../../i18n";

function ZoomableImage({ src, alt, onZoom }) {
  return (
    <button
      type="button"
      data-zoom-image
      onClick={() => onZoom({ src, alt })}
      title={t("Xem ảnh lớn")}
      aria-label={t("Xem ảnh lớn")}
      className="gg-term__image"
    >
      <img src={src} alt={alt} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
    </button>
  );
}

function Side({ label, speech, image, onZoom, children }) {
  return (
    <div className="flex min-h-[88px] flex-col">
      {label ? (
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="gg-term__label">{label}</p>
          <SpeakButton {...speech} className="h-8 w-8" iconClassName="h-3.5 w-3.5" />
        </div>
      ) : null}
      <div className="flex flex-1 items-center gap-4">
        <div className="min-w-0 flex-1 break-words">{children}</div>
        {image ? <ZoomableImage {...image} onZoom={onZoom} /> : null}
      </div>
    </div>
  );
}

/** Danh sách thuật ngữ dưới khu học: mỗi thẻ một hàng, thuật ngữ bên trái, định nghĩa bên phải. */
export default function TermList({ cards, sourceLanguage, targets, onZoom }) {
  const manyDefinitions = targets.length > 1;
  const imageOf = (src, alt) => (src ? { src: mediaUrl(src), alt } : null);

  return (
    <section>
      <h2 className="mb-4 text-lg font-bold">{t("Danh sách thuật ngữ")}</h2>
      <ol className="space-y-3">
        {cards.map((card, index) => (
          <li key={card.id ?? index} className="gg-term">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Side
                label={`${t("{number}. Thuật ngữ", { number: index + 1 })}${sourceLanguage ? ` · ${languageName(sourceLanguage)}` : ""}`}
                speech={{ text: card.term, lang: speechLang(sourceLanguage), label: t("Phát âm thanh cho thuật ngữ này") }}
                image={imageOf(card.termImage, card.term)}
                onZoom={onZoom}
              >
                <p className="font-semibold">{card.term}</p>
              </Side>
              <Side
                label={manyDefinitions ? "" : `${t("Định nghĩa")}${targets[0] ? ` · ${languageName(targets[0])}` : ""}`}
                speech={{ text: card.definition, lang: speechLang(targets[0]), label: t("Phát âm thanh cho định nghĩa này") }}
                image={manyDefinitions ? null : imageOf(definitionImagesOf(card)[0], card.definition)}
                onZoom={onZoom}
              >
                {manyDefinitions ? (
                  <CardDefinitions
                    definitions={definitionsOf(card)}
                    targets={targets}
                    renderImage={(column) => {
                      const image = imageOf(definitionImagesOf(card)[column], definitionsOf(card)[column]);
                      return image ? <ZoomableImage {...image} onZoom={onZoom} /> : null;
                    }}
                  />
                ) : (
                  <p className="text-gray-700">{card.definition}</p>
                )}
              </Side>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
