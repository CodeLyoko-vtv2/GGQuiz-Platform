import { companionArt } from "../../domain/companions";
import CompanionArt from "./CompanionArt";

const SPARKS = Array.from({ length: 12 }, (_, index) => ({ "--i": index }));

/**
 * Sân khấu của Siêu thú đang chọn. `effect` chạy một hiệu ứng ngắn:
 * "summon" | "levelup" | "starup" | "power"; `charged` giữ hào quang quá tải.
 */
function CompanionStage({ companion, effect, onEffectEnd, charged, accessory }) {
  const art = companionArt(companion);
  return (
    <div className="gg-fxstage" data-art={art} data-charged={charged || undefined}>
      <span className="gg-fxstage__floor" />
      <CompanionArt
        art={art}
        companion={companion}
        accessory={accessory}
        open={charged || effect === "power"}
        className="gg-fxstage__body"
      />
      {charged ? <span className="gg-fxstage__charge" /> : null}
      {effect ? (
        <span
          key={effect}
          className={`gg-fx gg-fx--${effect}`}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) onEffectEnd();
          }}
        >
          {SPARKS.map((style, index) => (
            <i key={index} style={style} />
          ))}
        </span>
      ) : null}
    </div>
  );
}

export default CompanionStage;
