import { useEffect, useRef, useState } from "react";
import { useCompanions } from "../../context/CompanionContext";
import { useUserSettings } from "../../context/UserSettingsContext";
import { equippedOf } from "../../domain/cosmetics";
import { companionArt, SPECIES } from "../../domain/companions";
import { playFx } from "../../utils/fxSounds";
import { t } from "../../i18n";
import CompanionArt from "../companion/CompanionArt";
import Tome from "../companion/Tome";

/** Khớp với animation gg-takeoff / gg-clockup trong companion.css */
const TAKEOFF_MS = 620;

/**
 * Trợ thủ chủ chiến đứng trên cổ thư ở góc dưới bên phải: bấm vào thì quắp cổ thư bay đi mở khung chat.
 * Khung đang mở thì nút ẩn đi.
 */
function AiLauncher({ hidden, onOpen }) {
  const { active } = useCompanions();
  const { user } = useUserSettings();
  const accessory = equippedOf(user).accessory;
  const [leaving, setLeaving] = useState(false);
  const timerRef = useRef(null);
  const art = active ? companionArt(active) : "bat";
  const label = t("Trò chuyện với {name}", { name: active?.name || SPECIES["huyet-doi"].name });

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const open = () => {
    if (leaving) return;
    if (art === "bat") {
      playFx("wings");
    } else {
      playFx("castoff");
      playFx("clockup");
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onOpen();
      return;
    }
    setLeaving(true);
    timerRef.current = setTimeout(() => {
      setLeaving(false);
      onOpen();
    }, TAKEOFF_MS);
  };

  return (
    <button
      type="button"
      data-sfx="hover"
      data-art={art}
      data-hidden={hidden || undefined}
      data-leaving={leaving || undefined}
      onClick={open}
      aria-label={label}
      aria-expanded={hidden}
      title={label}
      className="gg-launcher"
    >
      <span className="gg-launcher__pet">
        <CompanionArt art={art} companion={active} accessory={accessory} state={leaving ? "fly" : "idle"} />
      </span>
      {art !== "bat" ? (
        <svg className="gg-launcher__arc" viewBox="0 0 34 30" aria-hidden="true">
          <path d="M20 0 14 10l7 3-9 9 5 2-4 6" />
        </svg>
      ) : null}
      <span className="gg-launcher__tome">
        <Tome />
      </span>
    </button>
  );
}

export default AiLauncher;
