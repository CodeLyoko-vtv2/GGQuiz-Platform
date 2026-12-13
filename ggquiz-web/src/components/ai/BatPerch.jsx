import { useEffect, useRef, useState } from "react";
import BatMascot from "./BatMascot";
import { playBatSound } from "../../utils/batSound";
import { t } from "../../i18n";

const TAP_MS = 520;

/** Chỗ dơi đậu ở giữa mép trên khung Thần thú hộ mệnh; bấm vào thì vỗ cánh một nhịp và kêu. */
function BatPerch({ phase, mood }) {
  const [tapped, setTapped] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const poke = () => {
    playBatSound("poke");
    setTapped(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setTapped(false), TAP_MS);
  };

  const travelling = phase === "flying" || phase === "leaving";
  const state = travelling
    ? "fly"
    : phase === "unfurling"
      ? "brake"
      : tapped
        ? "tap"
        : mood === "thinking"
          ? "busy"
          : mood === "happy"
            ? "cheer"
            : "idle";

  return (
    <div className="gg-perch">
      <div className="gg-perch__flyer">
        <button
          type="button"
          onClick={poke}
          className="gg-perch__bat"
          aria-label={t("Chạm vào thần thú hộ mệnh")}
          title={t("Chạm vào thần thú hộ mệnh")}
        >
          <BatMascot state={state} carrying={travelling} className="h-full w-full" />
        </button>
      </div>
    </div>
  );
}

export default BatPerch;
