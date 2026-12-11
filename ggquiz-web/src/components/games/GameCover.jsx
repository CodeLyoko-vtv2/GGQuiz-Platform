// Ảnh bìa vẽ bằng SVG cho từng trò chơi (không cần tệp ảnh ngoài).

const STARS = [
  [18, 22], [52, 60], [88, 16], [120, 44], [170, 12], [214, 52], [248, 20], [296, 38], [304, 96], [14, 104], [276, 70], [70, 96],
];

function Backdrop({ id, from, to, color }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
        <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke={color} strokeOpacity="0.16" />
        </pattern>
      </defs>
      <rect width="320" height="180" fill={`url(#${id}-bg)`} />
      <rect width="320" height="180" fill={`url(#${id}-grid)`} />
    </>
  );
}

function Ship({ x, y, label, color }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-34 -10 L-22 -20 H22 L34 -10 V6 L18 16 H-18 L-34 6 Z" fill="#1b1d33" stroke={color} strokeWidth="2" />
      <path d="M-34 -2 L-44 8 L-34 6 Z M34 -2 L44 8 L34 6 Z M-6 16 L0 24 L6 16 Z" fill={color} />
      <text y="3" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="Rajdhani, sans-serif">
        {label}
      </text>
    </g>
  );
}

function TypeCover() {
  return (
    <>
      <Backdrop id="cover-type" from="#090a1c" to="#1a1550" color="#8e97fd" />
      {STARS.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={i % 3 ? 2 : 3} height={i % 3 ? 2 : 3} fill="#fff" opacity="0.55" />
      ))}
      <path d="M160 150 L92 52" stroke="#8e97fd" strokeWidth="9" opacity="0.3" />
      <path d="M160 150 L92 52" stroke="#e8eaff" strokeWidth="2.5" />
      <Ship x={88} y={44} label="HOU_" color="#ff4d6d" />
      <Ship x={212} y={34} label="____" color="#8e97fd" />
      <Ship x={262} y={92} label="___" color="#8e97fd" />
      <path d="M92 30 L96 40 L108 38 L99 46 L106 56 L95 52 L90 62 L87 51 L76 52 L85 45 L80 35 L90 40 Z" fill="#fbbf24" opacity="0.8" />
      <path d="M0 158 H320" stroke="#ff4d6d" strokeWidth="2" strokeDasharray="8 6" />
      <path d="M134 180 V166 L146 156 H174 L186 166 V180 Z" fill="#232329" stroke="#8e97fd" strokeWidth="2" />
      <path d="M153 160 V140 L160 132 L167 140 V160 Z" fill="#8e97fd" />
    </>
  );
}

function MatchCover() {
  const lit = new Set([1, 6]);
  return (
    <>
      <Backdrop id="cover-match" from="#04140f" to="#0d2b27" color="#34f5a0" />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 42 + (i % 4) * 61;
        const y = 24 + Math.floor(i / 4) * 47;
        const on = lit.has(i);
        return (
          <g key={i}>
            {on ? <rect x={x - 4} y={y - 4} width="61" height="46" fill="#34f5a0" opacity="0.22" /> : null}
            <path
              d={`M${x + 6} ${y} H${x + 53} V${y + 32} L${x + 47} ${y + 38} H${x} V${y + 6} Z`}
              fill={on ? "#0f3d2e" : "#12201f"}
              stroke={on ? "#34f5a0" : "#2f5c52"}
              strokeWidth={on ? 2.5 : 1.5}
            />
            <path d={`M${x + 11} ${y + 15} H${x + 42} M${x + 17} ${y + 24} H${x + 36}`} stroke={on ? "#eafff5" : "#4c7d72"} strokeWidth="3" />
          </g>
        );
      })}
      <path d="M129 43 H150 V90 H164" fill="none" stroke="#34f5a0" strokeWidth="3" />
      <path d="M10 10 H30 M10 10 V30 M310 170 H290 M310 170 V150" stroke="#34f5a0" strokeWidth="3" />
    </>
  );
}

function SonarCover() {
  return (
    <>
      <Backdrop id="cover-sonar" from="#03121f" to="#0a2740" color="#38bdf8" />
      {[26, 52, 80, 112].map((r, i) => (
        <circle key={r} cx="160" cy="34" r={r} fill="none" stroke="#38bdf8" strokeWidth="2" opacity={0.75 - i * 0.18} />
      ))}
      <path d="M160 34 L238 96 A100 100 0 0 1 190 129 Z" fill="#38bdf8" opacity="0.18" />
      <path d="M143 27 H152 L163 18 V50 L152 41 H143 Z" fill="#e0f4ff" />
      <path d="M169 24 Q177 34 169 44 M175 19 Q188 34 175 49" fill="none" stroke="#e0f4ff" strokeWidth="3" />
      <path d="M107 70 V180 M213 70 V180" stroke="#38bdf8" strokeOpacity="0.35" strokeDasharray="5 7" />
      {[
        [58, 96, false],
        [160, 122, true],
        [262, 82, false],
      ].map(([x, y, on]) => (
        <g key={x}>
          <path
            d={`M${x - 36} ${y} L${x - 24} ${y - 14} H${x + 24} L${x + 36} ${y} L${x + 24} ${y + 14} H${x - 24} Z`}
            fill={on ? "#0e4a6e" : "#10283d"}
            stroke="#38bdf8"
            strokeWidth={on ? 3 : 1.5}
          />
          <path d={`M${x - 18} ${y} H${x + 18}`} stroke="#e0f4ff" strokeWidth="3" opacity={on ? 1 : 0.55} />
        </g>
      ))}
      <path d="M0 156 H320" stroke="#fbbf24" strokeWidth="2" strokeDasharray="10 6" />
    </>
  );
}

function VoiceCover() {
  return (
    <>
      <Backdrop id="cover-voice" from="#180818" to="#351233" color="#f472b6" />
      <path d="M58 52 L96 72 V114 L58 134 L20 114 V72 Z" fill="#2a1030" stroke="#f472b6" strokeWidth="2.5" />
      <rect x="49" y="70" width="18" height="32" fill="#ffe4f3" />
      <path d="M42 92 V96 L50 108 H66 L74 96 V92 M58 108 V118 M48 119 H68" fill="none" stroke="#ffe4f3" strokeWidth="3.5" />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${108 + i * 22} ${70 - i * 6} Q${128 + i * 22} 93 ${108 + i * 22} ${116 + i * 6}`}
          fill="none"
          stroke="#f472b6"
          strokeWidth={5 - i}
          opacity={1 - i * 0.18}
        />
      ))}
      <path d="M256 26 L304 56 V130 L256 160 L208 130 V56 Z" fill="#f472b6" fillOpacity="0.14" stroke="#f9a8d4" strokeWidth="3" />
      <path d="M256 46 L286 66 V120 L256 140 L226 120 V66 Z" fill="none" stroke="#f9a8d4" strokeOpacity="0.55" />
      <path d="M208 92 L234 86 L228 104 L252 98 L244 122 M234 86 L240 62 M252 98 L272 90 L278 108" fill="none" stroke="#fff" strokeWidth="2.5" />
      <path d="M196 62 L206 58 L204 70 Z M192 122 L204 126 L194 134 Z M214 38 L222 42 L212 48 Z" fill="#fbcfe8" />
    </>
  );
}

const COVERS = {
  "type-invaders": TypeCover,
  "cyber-match": MatchCover,
  "sonar-defense": SonarCover,
  "voice-breaker": VoiceCover,
};

function GameCover({ gameId, className = "" }) {
  const Art = COVERS[gameId];
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <Art />
    </svg>
  );
}

export default GameCover;
