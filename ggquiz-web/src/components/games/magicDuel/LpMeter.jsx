// Đồng hồ Điểm Gốc: số chạy dần tới giá trị mới kèm tiếng tít tít.
import { useEffect, useRef, useState } from "react";
import { playDuelSound } from "./sounds";
import { t } from "../../../i18n";

const ROLL_MS = 900;

export default function LpMeter({ value, start }) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const from = shownRef.current;
    if (from === value) return undefined;
    let handle = 0;
    let began = null;
    let ticked = 0;
    const step = (now) => {
      began ??= now;
      const ratio = Math.min(1, (now - began) / ROLL_MS);
      shownRef.current = Math.round(from + (value - from) * ratio);
      setShown(shownRef.current);
      if (ratio === 1) {
        playDuelSound("settle");
        return;
      }
      if (now - ticked > 70) {
        playDuelSound("tick");
        ticked = now;
      }
      handle = requestAnimationFrame(step);
    };
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [value]);

  const ratio = Math.max(0, Math.min(1, shown / start));
  return (
    <div className="gg-duel-lp" data-low={ratio <= 0.25} role="meter" aria-label={t("Điểm gốc")} aria-valuenow={value} aria-valuemin={0} aria-valuemax={Math.max(start, value)}>
      <span className="gg-duel-lp__label">LP</span>
      <span className="gg-duel-lp__bar">
        <span style={{ width: `${ratio * 100}%` }} />
      </span>
      <span className="gg-duel-lp__value">{shown}</span>
    </div>
  );
}
