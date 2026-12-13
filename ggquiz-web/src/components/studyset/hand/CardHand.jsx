import { useEffect } from "react";
import { Decks } from "../../icons";
import HandCard from "./HandCard";
import { fanLayout, stackLayout } from "../../../domain/cardHandLayout";
import useElementSize from "../../../hooks/useElementSize";
import { t } from "../../../i18n";

/**
 * Xấp bài của một từ: xếp chồng hé mép, bấm thì xòe ra, bấm lại vào lá bất kỳ thì thu (bấm ra ngoài không thu). `cards` lấy từ `handOf` (thứ tự từ trên xuống).
 * Chiều cao do khung ngoài quyết định; lá tự co cho vừa.
 * `handKey` đổi là một xấp mới. `moverProps` điều khiển chuyển động của riêng xấp bài (nút xòe đứng yên),
 * `overlay` vẽ đè lên xấp và đi theo nó.
 */
function CardHand({ cards, handKey, spread, speakingNumber, onSpreadChange, onZoom, moverProps = {}, overlay }) {
  const [viewport, setViewport, { width, height }] = useElementSize();
  const { className = "", ...moverRest } = moverProps;

  useEffect(() => {
    if (!spread) viewport?.scrollTo({ left: 0 });
  }, [spread, viewport]);

  const layout = width && height ? (spread ? fanLayout : stackLayout)(cards.length, width, height) : null;
  const definitionCount = cards.filter((card) => card.role === "definition").length;

  return (
    <div className="gg-hand" data-spread={spread || undefined}>
      <div ref={setViewport} className="gg-hand__viewport" data-swipe={(spread && layout?.swipe) || undefined}>
        <div key={handKey} className={`gg-hand__mover ${className}`} {...moverRest}>
          {layout ? (
            <div className="gg-hand__table" style={{ width: layout.width, height: layout.height }}>
              {cards.map((card, position) => (
                <HandCard
                  key={card.number}
                  card={card}
                  definitionCount={definitionCount}
                  size={layout}
                  place={layout.places[position]}
                  covered={!spread && position > 0}
                  speaking={speakingNumber === card.number}
                  // Bấm vào mặt lá nào cũng được: đang xếp thì xòe, đang xòe thì thu
                  onToggle={() => onSpreadChange(!spread)}
                  onZoom={onZoom}
                />
              ))}
            </div>
          ) : null}
          {overlay}
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          data-card-control
          data-sfx="hover"
          onClick={() => onSpreadChange(!spread)}
          aria-pressed={spread}
          className="gg-btn gap-2! px-4 py-2 text-sm"
        >
          <Decks className="h-4 w-4" />
          {spread ? t("Thu bài") : t("Xòe bài")}
          <kbd className="gg-hand__key">Space</kbd>
        </button>
      </div>
    </div>
  );
}

export default CardHand;
