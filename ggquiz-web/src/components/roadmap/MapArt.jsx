import { useState } from "react";
import { MAP_HEIGHT, MAP_WIDTH } from "../../domain/roadmap";

const BACKGROUNDS = {
  fantasy: "/images/roadmap/fantasy-roadmap-bg.png",
  valorant: "/images/roadmap/valorant-roadmap-bg.png",
};

// Nền vẽ sẵn, lộ ra khi thiếu ảnh bản đồ
function DrawnBackdrop({ uiStyle }) {
  return (
    <svg className="gg-map__drawn" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} aria-hidden="true">
      {uiStyle === "fantasy" ? (
        <>
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#a9bf7a" />
          <path d="M0 260 180 90l150 150 170-200 190 220 160-130 210 190 180-160 160 150 200-130V0H0Z" fill="#8fa3b0" />
          <path d="M1090 0c-30 170 90 300 260 340s210-20 250-60V0Z" fill="#5fa9c4" />
          <path d="M340 0c60 200-120 260-60 420s300 150 330 300-60 140-40 180" fill="none" stroke="#6fb6cd" strokeWidth="22" />
          <path d="M0 660c140-40 260 30 420 90s200 100 210 150H0Z" fill="#e3edf2" />
          <rect x="24" y="24" width={MAP_WIDTH - 48} height={MAP_HEIGHT - 48} fill="none" stroke="#8a6a2f" strokeWidth="10" />
        </>
      ) : (
        <>
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#101a27" />
          {Array.from({ length: 17 }, (_, i) => (
            <path key={`v${i}`} d={`M${i * 100} 0v${MAP_HEIGHT}`} stroke="#1f3245" />
          ))}
          {Array.from({ length: 10 }, (_, i) => (
            <path key={`h${i}`} d={`M0 ${i * 100}h${MAP_WIDTH}`} stroke="#1f3245" />
          ))}
          {[0, 1, 2, 3].map((ring) => (
            <g key={ring} fill="none" stroke={ring % 2 ? "#ff4655" : "#2b7f8c"} strokeOpacity="0.6">
              <ellipse cx="520" cy="560" rx={110 + ring * 60} ry={70 + ring * 42} />
              <ellipse cx="1090" cy="320" rx={120 + ring * 62} ry={60 + ring * 40} />
            </g>
          ))}
          <path d="M40 110V40h90M1470 40h90v70M1560 790v70h-90M130 860H40v-70" fill="none" stroke="#6c7f92" strokeWidth="8" />
        </>
      )}
    </svg>
  );
}

export function MapBackdrop({ uiStyle }) {
  const [failed, setFailed] = useState("");
  const source = BACKGROUNDS[uiStyle] ?? BACKGROUNDS.valorant;

  return (
    <>
      <DrawnBackdrop uiStyle={uiStyle} />
      {failed === source ? null : (
        <img className="gg-map__image" src={source} alt="" draggable={false} onError={() => setFailed(source)} />
      )}
    </>
  );
}

/** Người đang đứng ở chặng hiện tại: nhà thám hiểm (Fantasy) hoặc con trỏ chiến dịch (Valorant). */
export function Explorer({ uiStyle }) {
  return (
    <svg className="gg-explorer" viewBox="0 0 40 48" aria-hidden="true">
      {uiStyle === "fantasy" ? (
        <>
          <path d="M31 8v38" stroke="#6b3f12" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="31" cy="7" r="3.6" fill="#ffd35c" stroke="#6b3f12" />
          <path d="M8 24c-4 2-5 11-1 15h6Z" fill="#8a5a2b" stroke="#3b220c" />
          <path d="M20 16c-8 4-11 18-10 29h20c1-11-2-25-10-29Z" fill="#2f6b4f" stroke="#163425" strokeWidth="1.4" />
          <circle cx="20" cy="14" r="7.5" fill="#f0c9a0" stroke="#3b220c" />
          <path d="M9 12c3-1 4-9 11-9s8 8 11 9c-6 2-16 2-22 0Z" fill="#8e2638" stroke="#3b0d16" strokeWidth="1.2" />
          <path d="M17 15h.5M23 15h.5" stroke="#3b220c" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M20 46 5 18l15-14 15 14Z" fill="#0f1923" stroke="#18e0b8" strokeWidth="2.4" />
          <path d="m20 12 8 9-8 13-8-13Z" fill="#ff4655" />
          <path d="m20 19 3 4-3 4-3-4Z" fill="#ece8e1" />
        </>
      )}
    </svg>
  );
}

/** Đích của lộ trình: rương kho báu, bật nắp khi đã vượt qua mọi chặng. */
export function TreasureChest({ open }) {
  return (
    <svg className="gg-chest" viewBox="0 0 64 56" data-open={open} aria-hidden="true">
      {open ? <ellipse className="gg-chest__glow" cx="32" cy="24" rx="30" ry="20" /> : null}
      <path className="gg-chest__body" d="M8 28h48v22H8Z" />
      <path className="gg-chest__band" d="M16 28v22M48 28v22M8 36h48" />
      <g className="gg-chest__lid">
        <path className="gg-chest__body" d="M8 28V20c0-7 8-11 24-11s24 4 24 11v8Z" />
        <path className="gg-chest__band" d="M16 12v16M48 12v16" />
      </g>
      {open ? <path className="gg-chest__coins" d="M14 28c4-7 9-5 12-2 3-6 10-6 13 0 4-4 9-3 11 2Z" /> : null}
      <path className="gg-chest__lock" d="M27 26h10v11l-5 4-5-4Z" />
    </svg>
  );
}
