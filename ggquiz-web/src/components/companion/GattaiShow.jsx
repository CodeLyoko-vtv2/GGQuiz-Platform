import { useEffect } from "react";
import { companionArt } from "../../domain/companions";
import { GATTAI_SLOTS } from "../../domain/gattai";
import { cryOf } from "../../domain/mechaFusion";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import CompanionArt from "./CompanionArt";
import { SLOT_LABELS } from "./gattai/slotLabels";

/** Tổng thời gian hoạt cảnh; khớp các mốc delay của .gg-gattai trong styles/companion.css. */
export const GATTAI_MS = 4200;

// Thứ tự lắp như Super Sentai: hai chân, hai tay, cuối cùng là đầu (ms, trùng các mốc gg-gattai-dock-*)
const DOCKS = { rightLeg: 900, leftLeg: 1200, rightArm: 1550, leftArm: 1850, head: 2250 };

/**
 * Hợp thể Gattai: 5 Siêu thú hiện ở 5 hướng quanh khung lắp ráp, lần lượt lao vào khớp nối kèm tia năng lượng
 * (chân, tay, rồi đầu), Siêu Robot hoàn chỉnh bừng sáng và hiện tên chiến thần.
 * `parts`: các Siêu thú theo thứ tự GATTAI_SLOTS; `name`: tên dạng hợp thể.
 */
function GattaiShow({ parts, name }) {
  useEffect(() => {
    playFx("fusion");
    const timers = Object.values(DOCKS).map((at) => window.setTimeout(() => playFx("castoff"), at));
    timers.push(window.setTimeout(() => playFx("clockup"), 2700));
    timers.push(window.setTimeout(() => playFx("starup"), 2950));
    timers.push(window.setTimeout(() => playFx(cryOf({ species: "fusion", gattai: {}, fusedFrom: [parts[0]?.species] })), 3200));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [parts]);

  return (
    <div className="gg-gattai" aria-hidden="true">
      <span className="gg-gattai__grid" />
      {GATTAI_SLOTS.map((slot, index) => {
        const part = parts[index];
        if (!part) return null;
        return (
          <span key={slot} className="gg-gattai__part" data-slot={slot}>
            <CompanionArt art={companionArt(part)} companion={part} open className="h-16 w-28" />
            <span className="gg-gattai__tag">{t(SLOT_LABELS[slot])}</span>
            <span className="gg-gattai__beam" />
          </span>
        );
      })}
      <span className="gg-gattai__result">
        <CompanionArt art="gattai" species={parts.map((part) => part?.species)} open className="h-40 w-64" />
      </span>
      <span className="gg-gattai__flash" />
      <span className="gg-gattai__title">
        <small>{t("HỢP THỂ!")}</small>
        {name}
      </span>
    </div>
  );
}

export default GattaiShow;
