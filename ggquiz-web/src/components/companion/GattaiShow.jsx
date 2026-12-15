import { useEffect } from "react";
import { companionArt } from "../../domain/companions";
import { playFx } from "../../utils/fxSounds";
import CompanionArt from "./CompanionArt";

/** Tổng thời gian hoạt cảnh; khớp các mốc delay của .gg-gattai trong styles/companion.css. */
export const GATTAI_MS = 3400;

// Tiếng khóa giáp lúc từng bộ phận cắm vào thân (ms, trùng các mốc gg-dock-*)
const CLANKS = [1500, 1750, 2000, 2200];

/**
 * Hợp thể kiểu Gattai: các nguyên liệu tụ về giữa và tách rời bộ phận, rồi cánh, chân, hai mảnh giáp,
 * ngực, đầu và sừng của linh thú mới lần lượt bay vào ráp lại, kết bằng một luồng sáng.
 */
function GattaiShow({ parts }) {
  useEffect(() => {
    playFx("fusion");
    const timers = CLANKS.map((at) => window.setTimeout(() => playFx("castoff"), at));
    timers.push(window.setTimeout(() => playFx("clockup"), 2550));
    timers.push(window.setTimeout(() => playFx("starup"), 2800));
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  return (
    <div className="gg-gattai" aria-hidden="true">
      <span className="gg-gattai__grid" />
      {parts.map((part, index) => (
        <span key={part.id} className="gg-gattai__part" style={{ "--angle": `${(360 / parts.length) * index}deg` }}>
          <CompanionArt art={companionArt(part)} companion={part} open className="h-20 w-32" />
        </span>
      ))}
      <span className="gg-gattai__beam" />
      <span className="gg-gattai__result">
        <CompanionArt art="beast" className="h-36 w-56" />
      </span>
      <span className="gg-gattai__flash" />
    </div>
  );
}

export default GattaiShow;
