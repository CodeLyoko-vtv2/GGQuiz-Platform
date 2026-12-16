import { useEffect, useRef, useState } from "react";
import { useCompanions } from "../../context/CompanionContext";
import { useUserSettings } from "../../context/UserSettingsContext";
import { equippedOf } from "../../domain/cosmetics";
import { companionArt, SPECIES } from "../../domain/companions";
import { playBatSound } from "../../utils/batSound";
import { playFx } from "../../utils/fxSounds";
import CompanionArt from "../companion/CompanionArt";
import { t } from "../../i18n";

const TAP_MS = 520;

/** Chỗ Siêu thú chủ chiến đậu ở giữa mép trên khung trò chuyện; bấm vào thì cử động một nhịp và kêu. */
function BatPerch({ phase, mood }) {
  const [tapped, setTapped] = useState(false);
  const timerRef = useRef(null);
  const { active } = useCompanions();
  const { user } = useUserSettings();
  const accessory = equippedOf(user).accessory;
  const art = active ? companionArt(active) : "bat";
  const label = t("Chạm vào {name}", { name: active?.name || SPECIES["huyet-doi"].name });

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const poke = () => {
    if (art === "bat") playBatSound("poke");
    else playFx("castoff");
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
          aria-label={label}
          title={label}
        >
          <CompanionArt
            art={art}
            companion={active}
            accessory={accessory}
            state={state}
            carrying={travelling}
            open={tapped}
            className="h-full w-full"
          />
        </button>
      </div>
    </div>
  );
}

export default BatPerch;
