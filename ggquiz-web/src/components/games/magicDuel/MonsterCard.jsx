// Lá quái thú: tên, sao cấp độ, khung tranh 3:4, hiệu ứng và ATK / DEF. Thiếu tệp tranh thì vẽ ấn vector.
import { useState } from "react";
import { MONSTER_TEXT } from "./labels";
import { artUrl, MONSTERS } from "./monsters";

/** Ấn thay tranh: vòng phép, ngôi sao và con mắt theo màu của quái thú. */
function Emblem({ color }) {
  return (
    <svg viewBox="0 0 90 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <rect width="90" height="120" fill="#111827" />
      <circle cx="45" cy="60" r="38" fill={color} opacity="0.18" />
      <circle cx="45" cy="60" r="32" fill="none" stroke={color} strokeWidth="1.5" />
      <path d="M45 30 L53 50 L75 52 L58 66 L64 88 L45 76 L26 88 L32 66 L15 52 L37 50 Z" fill={color} opacity="0.75" />
      <path d="M30 61 Q45 47 60 61 Q45 73 30 61 Z" fill="#0b1016" stroke="#fde68a" strokeWidth="1.5" />
      <circle cx="45" cy="60" r="4" fill="#fde68a" />
    </svg>
  );
}

export function MonsterArt({ id, alt = "" }) {
  const [missing, setMissing] = useState(false);
  const monster = MONSTERS[id];
  if (missing) return <Emblem color={monster.color} />;
  return <img src={artUrl(monster.art)} alt={alt} draggable="false" className="h-full w-full object-cover" onError={() => setMissing(true)} />;
}

export default function MonsterCard({ id }) {
  const monster = MONSTERS[id];
  const text = MONSTER_TEXT[id];
  return (
    <article className="gg-monster" style={{ "--monster": monster.color }}>
      <h4 className="gg-monster__name">{text.name}</h4>
      <p className="gg-monster__stars" aria-hidden="true">
        {"★".repeat(monster.level)}
      </p>
      <div className="gg-monster__art">
        <MonsterArt id={id} alt={text.name} />
      </div>
      <p className="gg-monster__effect">{text.effect}</p>
      <p className="gg-monster__stats">
        ATK / {monster.atk} · DEF / {monster.def}
      </p>
    </article>
  );
}
