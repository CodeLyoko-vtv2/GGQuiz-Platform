import { useId } from "react";
import { pedestalTier } from "../../domain/leaderboard";
import { t } from "../../i18n";

// Màu kim loại: sáng, giữa, tối
const METALS = {
  gold: ["#fff3bf", "#ffc83d", "#9a6200"],
  silver: ["#ffffff", "#c6d4e4", "#61738c"],
  bronze: ["#ffd2ae", "#d9773a", "#7a3214"],
};
const RIBBONS = { gold: ["#d62f45", "#9d1730"], silver: ["#3b6fd4", "#25468c"], bronze: ["#2f9a6b", "#1c6144"] };

/** Huy chương Vàng / Bạc / Đồng cho hạng 1–3. */
function MedalEmblem({ place, className = "" }) {
  const tier = pedestalTier(place);
  const [light, mid, dark] = METALS[tier];
  const [ribbon, ribbonDark] = RIBBONS[tier];
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  return (
    <svg viewBox="0 0 64 76" className={className} role="img" aria-label={t("Huy chương hạng {place}", { place })}>
      <defs>
        <linearGradient id={`medal${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.5" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <path d="M13 0h15l10 30H23z" fill={ribbon} />
      <path d="M51 0H36L26 30h15z" fill={ribbonDark} />
      <circle cx="32" cy="49" r="25" fill={`url(#medal${id})`} stroke={dark} strokeWidth="1.5" />
      <circle cx="32" cy="49" r="19" fill="none" stroke={light} strokeWidth="1.5" strokeDasharray="2.2 2.2" />
      <circle cx="32" cy="49" r="15.5" fill={mid} stroke={dark} strokeWidth="1" />
      <text
        x="32"
        y="57.5"
        textAnchor="middle"
        fontFamily="Barlow Condensed, Philosopher, serif"
        fontSize="24"
        fontWeight="800"
        fill={dark}
        stroke={light}
        strokeWidth="0.6"
        aria-hidden="true"
      >
        {place}
      </text>
    </svg>
  );
}

export default MedalEmblem;
