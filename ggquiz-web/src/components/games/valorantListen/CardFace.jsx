import CardImage from "../CardImage";
import { definitionName } from "../../../domain/cardLanguages";
import { fieldIndex } from "../../../domain/bangbang/vocabulary";
import { t } from "../../../i18n";

/** Mặt trước của lá bài: hình, thuật ngữ, phiên âm và mọi định nghĩa. */
export default function CardFace({ entry, targets }) {
  const { term, definitions, images } = entry.face;
  return (
    <div className="gg-listen-face__body">
      {images.length ? (
        <CardImage card={{ image: images[0], definition: term.text }} className="mx-auto mb-2 max-h-28 object-contain" />
      ) : null}
      <p className="font-display text-2xl leading-tight font-bold break-words">{term.text}</p>
      {term.partOfSpeech || term.phonetic ? (
        <p className="mt-1 text-sm text-gg-accent-text">
          {term.partOfSpeech ? <em className="mr-2">({term.partOfSpeech})</em> : null}
          {term.phonetic}
        </p>
      ) : null}
      <dl className="mt-3 space-y-2 border-t border-gg-border pt-3">
        {definitions.map((definition) => {
          const index = fieldIndex(definition.field);
          return (
            <div key={definition.field}>
              <dt className="text-[10px] font-bold tracking-widest text-gg-muted uppercase">
                {definitionName(targets[index], index, targets.length) || t("Định nghĩa")}
              </dt>
              <dd className="text-base break-words">
                {definition.text}
                {definition.phonetic ? <span className="ml-2 text-sm text-gg-accent-text">{definition.phonetic}</span> : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
