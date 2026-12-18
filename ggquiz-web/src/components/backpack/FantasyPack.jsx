import PackLoot from "./PackLoot";

const BODY = "M44 86c0-10 8-16 20-16h72c12 0 20 6 20 16l6 90c1 17-9 26-24 26H62c-15 0-25-9-24-26Z";
// Nắp úp xuống từ bản lề y = 70
const FLAP = "M46 76c1-9 8-12 18-12h72c10 0 17 3 18 12l3 38c1 9-4 15-13 19-27 12-61 12-88 0-9-4-14-10-13-19Z";
// Nắp đã lật lên: thấy mặt lót phía trong
const LID = "M46 72c1 7 8 6 18 6h72c10 0 17 1 18-6l-4-34c-2-13-13-20-27-20H77c-14 0-25 7-27 20Z";

const Buckle = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect className="gg-pack__metal" x="-9" y="0" width="18" height="16" rx="3" />
    <rect className="gg-pack__metal-hole" x="-5" y="4" width="10" height="8" rx="1.5" />
    <path className="gg-pack__engrave" d="M-7 2h2M5 2h2M-7 14h2M5 14h2" />
  </g>
);

/** Balo da của nhà thám hiểm: quai da, khóa đồng chạm khắc, hai túi phụ và huy hiệu pha lê. */
export default function FantasyPack({ uid }) {
  const leather = `url(#${uid}-leather)`;
  const flap = `url(#${uid}-flap)`;
  const metal = `url(#${uid}-metal)`;
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-leather`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="gg-pack__stop-hi" />
          <stop offset="0.45" className="gg-pack__stop-mid" />
          <stop offset="1" className="gg-pack__stop-lo" />
        </linearGradient>
        <linearGradient id={`${uid}-flap`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" className="gg-pack__stop-hi" />
          <stop offset="1" className="gg-pack__stop-mid" />
        </linearGradient>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="gg-pack__stop-metal-hi" />
          <stop offset="0.5" className="gg-pack__stop-metal" />
          <stop offset="1" className="gg-pack__stop-metal-lo" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" className="gg-pack__stop-glow" />
          <stop offset="0.55" className="gg-pack__stop-glow-mid" />
          <stop offset="1" className="gg-pack__stop-glow-end" />
        </radialGradient>
      </defs>
      <g style={{ "--pk-metal-fill": metal }}>
        <ellipse className="gg-pack__shadow" cx="100" cy="212" rx="74" ry="8" />

        {/* Quai xách và quai đeo phía sau */}
        <path className="gg-pack__strap-line" d="M76 72c0-20 10-28 24-28s24 8 24 28" />
        <path className="gg-pack__strap-line" d="M50 90C24 98 22 150 42 186M150 90c26 8 28 60 8 96" />

        {/* Mặt lót của nắp khi đã lật lên */}
        <g className="gg-pack__lid">
          <path className="gg-pack__lining" d={LID} />
          <path className="gg-pack__stitch" d="M55 66l-3-27c-1-9 11-15 25-15h46c14 0 26 6 25 15l-3 27" />
          <path fill={leather} d="M88 20h24v-7c0-3-2-5-5-5H93c-3 0-5 2-5 5Z" />
          <Buckle x={100} y={10} />
        </g>

        <ellipse className="gg-pack__mouth" cx="100" cy="80" rx="54" ry="13" />
        <ellipse className="gg-pack__glow" cx="100" cy="68" rx="76" ry="48" fill={`url(#${uid}-glow)`} />
        <PackLoot />

        {/* Túi phụ hai bên */}
        {[22, 148].map((x) => (
          <g key={x} transform={`translate(${x} 118)`}>
            <path fill={leather} className="gg-pack__edge" d="M4 4h22c3 0 5 2 5 6v48c0 8-6 12-14 12h-4C5 70-1 66-1 58V10c0-4 2-6 5-6Z" />
            <path fill={flap} className="gg-pack__edge" d="M-2 6c0-4 3-6 7-6h20c4 0 7 2 7 6v14c-10 8-24 8-34 0Z" />
            <circle fill={metal} cx="15" cy="21" r="4.5" />
          </g>
        ))}

        {/* Thân balo: mép trên cong xuống để lộ miệng túi */}
        <path fill={leather} className="gg-pack__edge" d={BODY} />
        <path className="gg-pack__mouth-rim" d="M47 82c12 12 94 12 106 0" />
        <path className="gg-pack__stitch" d="M51 100l-5 76c-1 12 6 19 18 19h72c12 0 19-7 18-19l-5-76" />
        <path fill={metal} d="M40 182c0 13 9 20 22 20h8c-16-2-26-9-30-20ZM160 182c0 13-9 20-22 20h-8c16-2 26-9 30-20Z" />

        {/* Túi trước */}
        <path fill={flap} className="gg-pack__edge" d="M68 144h64c4 0 6 2 6 6l-2 30c-1 8-6 12-14 12H78c-8 0-13-4-14-12l-2-30c0-4 2-6 6-6Z" />
        <path className="gg-pack__stitch" d="M71 152h58l-2 27c0 4-3 6-7 6H80c-4 0-7-2-7-6Z" />
        <path className="gg-pack__trim" d="M78 162h44" />

        {/* Ổ khóa trên thân */}
        <rect fill={metal} x="90" y="134" width="20" height="9" rx="2" />

        {/* Cuộn chăn buộc dưới đáy */}
        <rect className="gg-pack__bedroll" x="46" y="196" width="108" height="16" rx="8" />
        <path className="gg-pack__strap-line" d="M72 194v20M128 194v20" />

        {/* Nắp đang úp */}
        <g className="gg-pack__flap">
          <path fill={flap} className="gg-pack__edge" d={FLAP} />
          <path className="gg-pack__stitch" d="M55 74h90l3 40c1 6-3 10-10 13-23 10-53 10-76 0-7-3-11-7-10-13Z" />
          <path className="gg-pack__trim" d="M50 108c31 14 69 14 100 0" />
          {/* Huy hiệu pha lê */}
          <path fill={metal} d="m100 80 18 9v16l-18 11-18-11V89Z" />
          <path className="gg-pack__gem" d="m100 85 12 7v11l-12 8-12-8V92Z" />
          <path className="gg-pack__gem-shine" d="m100 85 0 13-12-6ZM100 98l12 5-12 8Z" />
        </g>

        {/* Dây da và khóa cài: bật ra trước khi nắp lật */}
        <g className="gg-pack__clasp">
          <path fill={leather} className="gg-pack__edge" d="M92 116h16v20l-8 8-8-8Z" />
          <Buckle x={100} y={126} />
        </g>
      </g>
    </>
  );
}
