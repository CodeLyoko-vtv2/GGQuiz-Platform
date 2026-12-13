/**
 * Các chặng mở / đóng khung Thần thú hộ mệnh:
 *   closed → flying (dơi bay vào) → unfurling (thả cuộn) → open
 *   open → furling (cuộn thu lên) → leaving (dơi bay đi) → closed
 * Thời lượng phải khớp với animation trong styles/assistantScroll.css.
 */
import { useEffect, useState } from "react";
import { playBatSound } from "../../utils/batSound";

export const FLY_MS = 600;
export const UNFURL_MS = 500;
export const FURL_MS = 340;
export const LEAVE_MS = 460;

const NEXT = {
  flying: { phase: "unfurling", after: FLY_MS },
  unfurling: { phase: "open", after: UNFURL_MS },
  furling: { phase: "leaving", after: FURL_MS },
  leaving: { phase: "closed", after: LEAVE_MS },
};

const SOUNDS = {
  flying: ["arrive"],
  unfurling: ["dock", "unfurl"],
  furling: ["furl"],
  leaving: ["leave"],
};

// Đổi ý giữa chừng thì đi tiếp từ đúng chỗ đang đứng: dơi còn đậu thì không phải bay vào lại
const ON_OPEN = { closed: "flying", leaving: "flying", furling: "unfurling" };
const ON_CLOSE = { open: "furling", unfurling: "furling", flying: "leaving" };

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export default function useScrollPhase(open) {
  const [phase, setPhase] = useState(open ? "open" : "closed");

  useEffect(() => {
    if (reducedMotion()) {
      setPhase(open ? "open" : "closed");
      return;
    }
    setPhase((current) => (open ? ON_OPEN : ON_CLOSE)[current] || current);
  }, [open]);

  useEffect(() => {
    SOUNDS[phase]?.forEach(playBatSound);
    const next = NEXT[phase];
    if (!next) return undefined;
    const timer = setTimeout(() => setPhase(next.phase), next.after);
    return () => clearTimeout(timer);
  }, [phase]);

  return phase;
}
