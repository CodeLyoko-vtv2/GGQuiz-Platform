/**
 * Hai biểu trưng "GG" vẽ trên lưới 64×64. Mỗi chữ G là ba mảnh hình học rời nhau, khe cắt chéo 45°.
 * favicon.svg / favicon-fantasy.svg trong public/ dùng đúng các đường này; sửa ở đây thì sửa cả hai.
 */
const BLADES = [
  "M7 0H22L15 7H7V11L0 18V7Z", // lưỡi trên
  "M0 22L7 15V25H16L9 32H7L0 25Z", // lưỡi dưới
  "M17 14H22V25L15 32H12L15 29V20H11Z", // móc trong
];

function Blades({ x, y, fill }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={fill}>
      {BLADES.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

/** Valorant: khung vát góc nền mực, GG đỏ, mảnh vát cyan Radianite và kem. */
export function ValorantMark() {
  return (
    <>
      <path d="M15 2H62V49L49 62H2V15Z" fill="#0F1923" stroke="#FF4655" strokeWidth="2.5" />
      <path d="M62 54V58L58 62H54Z" fill="#18E0B8" />
      <path d="M12 51H18L12 57H6Z" fill="#ECE8E1" />
      <Blades x={8} y={16} fill="#FF4655" />
      <Blades x={34} y={16} fill="#FF4655" />
      <path d="M51 9H56L51 14H46Z" fill="#18E0B8" />
    </>
  );
}

/** Fantasy: huy hiệu học viện, viền vàng đồng, đường chỉ tím, nền đá phiến. */
export function FantasyMark() {
  return (
    <>
      <path d="M32 2 60 11V36C60 49 47 58 32 62 17 58 4 49 4 36V11Z" fill="#1B1F38" stroke="#C89B3C" strokeWidth="3" />
      <path d="M32 7 55.500 14.500V36C55.500 46 45 53.500 32 57.500 19 53.500 8.500 46 8.500 36V14.500Z" fill="none" stroke="#7C69EF" strokeWidth="1.5" />
      <g transform="translate(11.3 18.4) scale(.86)">
        <Blades x={0} y={0} fill="#E0B04B" />
        <Blades x={26} y={0} fill="#8F7DFF" />
      </g>
      <path d="M32 9 35 13 32 17 29 13Z" fill="#E0B04B" />
      <path d="M32 48.500 34.500 51.500 32 55 29.500 51.500Z" fill="#C89B3C" />
    </>
  );
}
