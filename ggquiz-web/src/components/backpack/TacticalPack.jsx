import PackLoot from "./PackLoot";

const BODY = "M42 84 58 70h84l16 14 4 100-18 18H56l-18-18Z";
// Nắp úp xuống từ bản lề y = 70
const FLAP = "M45 76 58 64h84l13 12 2 44-20 18H63l-20-18Z";
// Nắp đã lật lên: thấy mặt lót phía trong
const LID = "M45 70 58 80h84l13-10-5-40-18-14H68L50 30Z";
const MOLLE_ROWS = [156, 169, 182];

/** Balo chiến thuật: vát góc, dây đai MOLLE, khóa từ tính phát sáng và mã hiệu. */
export default function TacticalPack({ uid, code }) {
  const shell = `url(#${uid}-shell)`;
  const flap = `url(#${uid}-flap)`;
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="gg-pack__stop-hi" />
          <stop offset="0.45" className="gg-pack__stop-mid" />
          <stop offset="1" className="gg-pack__stop-lo" />
        </linearGradient>
        <linearGradient id={`${uid}-flap`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" className="gg-pack__stop-hi" />
          <stop offset="1" className="gg-pack__stop-mid" />
        </linearGradient>
        {/* Sợi carbon */}
        <pattern id={`${uid}-weave`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect className="gg-pack__weave" width="3" height="3" />
          <rect className="gg-pack__weave" x="3" y="3" width="3" height="3" />
        </pattern>
        {/* Rằn ri: chỉ hiện với mẫu forest */}
        <pattern id={`${uid}-camo`} width="52" height="46" patternUnits="userSpaceOnUse">
          <path className="gg-pack__camo-dark" d="M2 8c8-10 22-2 18 7S4 24 2 8ZM32 30c10-6 22 2 16 10s-22 4-16-10Z" />
          <path className="gg-pack__camo-light" d="M30 4c8-4 18 4 12 11S24 12 30 4ZM6 34c7-5 17 0 13 7S3 42 6 34Z" />
        </pattern>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" className="gg-pack__stop-glow" />
          <stop offset="0.55" className="gg-pack__stop-glow-mid" />
          <stop offset="1" className="gg-pack__stop-glow-end" />
        </radialGradient>
      </defs>

      <ellipse className="gg-pack__shadow" cx="100" cy="212" rx="76" ry="8" />

      {/* Quai xách và quai đeo phía sau */}
      <path className="gg-pack__strap-line" d="M76 72V54l10-10h28l10 10v18" />
      <path className="gg-pack__strap-line" d="M48 92 26 108v62l18 22M152 92l22 16v62l-18 22" />

      {/* Mặt lót của nắp khi đã lật lên */}
      <g className="gg-pack__lid">
        <path className="gg-pack__lining" d={LID} />
        <path className="gg-pack__stitch" d="M55 66l-1-34 16-10h60l16 10-1 34" />
        <path className="gg-pack__trim" d="M72 32h56" />
        <path className="gg-pack__lock" d="m90 16 4-9h12l4 9-4 6H94Z" />
        <text className="gg-pack__code" x="100" y="52">{code}</text>
      </g>

      <path className="gg-pack__mouth" d="M48 80 62 68h76l14 12-14 13H62Z" />
      <ellipse className="gg-pack__glow" cx="100" cy="68" rx="78" ry="48" fill={`url(#${uid}-glow)`} />
      {/* Vòng quét radar ở miệng túi */}
      <g className="gg-pack__radar">
        <path d="M58 74a42 18 0 0 1 84 0M74 76a26 11 0 0 1 52 0" />
      </g>
      <PackLoot />

      {/* Túi phụ hai bên */}
      {[20, 152].map((x) => (
        <g key={x} transform={`translate(${x} 116)`}>
          <path fill={shell} className="gg-pack__edge" d="M5 0h18l5 6v58l-7 8H7l-7-8V6Z" />
          <path fill={flap} className="gg-pack__edge" d="M0 6 5 0h18l5 6v12l-8 6H8l-8-6Z" />
          <path className="gg-pack__trim" d="M7 16h14" />
          <path className="gg-pack__webbing" d="M3 40h22M3 52h22" />
        </g>
      ))}

      {/* Thân balo */}
      <path fill={shell} className="gg-pack__edge" d={BODY} />
      <path fill={`url(#${uid}-weave)`} d={BODY} />
      <path className="gg-pack__camo" fill={`url(#${uid}-camo)`} d={BODY} />
      <path className="gg-pack__mouth-rim" d="M46 82 62 94h76l16-12" />
      <path className="gg-pack__trim" d="m46 150-3 32 12 12M154 150l3 32-12 12" />

      {/* Tấm MOLLE phía trước */}
      <path fill={flap} className="gg-pack__edge" d="M64 148h72l4 6v36l-8 8H68l-8-8v-36Z" />
      {MOLLE_ROWS.map((y) => (
        <g key={y}>
          <path className="gg-pack__webbing" d={`M64 ${y}h72`} />
          <path className="gg-pack__bartack" d={`M78 ${y - 3}v6M93 ${y - 3}v6M108 ${y - 3}v6M123 ${y - 3}v6`} />
        </g>
      ))}

      {/* Đế khóa từ */}
      <path className="gg-pack__metal" d="m86 138 4-4h20l4 4-4 8H90Z" />

      {/* Nắp đang úp */}
      <g className="gg-pack__flap">
        <path fill={flap} className="gg-pack__edge" d={FLAP} />
        <path fill={`url(#${uid}-weave)`} d={FLAP} />
        <path className="gg-pack__camo" fill={`url(#${uid}-camo)`} d={FLAP} />
        <path className="gg-pack__stitch" d="M55 74h90l1 42-16 14H70l-16-14Z" />
        <path className="gg-pack__trim" d="M50 112 66 126h20M150 112l-16 14h-20" />
        <path className="gg-pack__patch" d="M78 84h44v22H78Z" />
        <text className="gg-pack__code" x="100" y="99">{code}</text>
        <path className="gg-pack__chevron" d="m56 82 8 6-8 6M144 82l-8 6 8 6" />
      </g>

      {/* Khóa từ tính: nhả ra trước khi nắp lật */}
      <g className="gg-pack__clasp">
        <path fill={shell} className="gg-pack__edge" d="M90 116h20v18l-4 6H94l-4-6Z" />
        <circle className="gg-pack__lock-halo" cx="100" cy="134" r="14" />
        <path className="gg-pack__lock" d="m91 134 4-7h10l4 7-4 7H95Z" />
        <circle className="gg-pack__lock-core" cx="100" cy="134" r="2.600" />
      </g>
    </>
  );
}
