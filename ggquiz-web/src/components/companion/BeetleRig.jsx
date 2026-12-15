/**
 * Thánh Giáp Trùng dựng bằng SVG lắp ghép (nhân vật riêng của GGQuiz), cùng chuẩn với dơi cơ khí:
 * mỗi bộ phận là một <g> riêng (sừng, đầu, ngực, hai mảnh giáp cánh, cánh màng, sáu chân, lõi) để
 * CSS cho chuyển động, đổi màu theo sao và tháo rời / ráp lại khi hợp thể (styles/companion.css).
 *   open: bật giáp cánh (Cast Off), cánh màng rung
 * Màu lấy từ biến --gg-rig-* (đổi theo phong cách và theo số sao trên .gg-companion[data-tier]).
 */

// Ba chân một bên, khớp tại mép giáp; nét gãy góc như chân cơ khí
function Legs() {
  return (
    <>
      <path className="gg-rig__leg" d="M92 98 70 90 52 102 46 98" />
      <path className="gg-rig__leg" d="M90 112 62 116 48 134 42 132" />
      <path className="gg-rig__leg" d="M96 126 78 140 74 156 68 156" />
      <path className="gg-rig__joint" d="m70 86 4 4-4 4-4-4ZM62 112l4 4-4 4-4-4ZM78 136l4 4-4 4-4-4Z" />
    </>
  );
}

// Cánh màng bên trái (dưới giáp), gốc ở vai (112, 72)
function Wing() {
  return (
    <>
      <path className="gg-rig__membrane" d="M114 72C84 44 36 34 6 50c28 8 52 22 78 44 10-2 20-10 30-22Z" />
      <path className="gg-rig__vein" d="M112 72 30 48M104 80 46 62M96 88 70 76" />
    </>
  );
}

// Mảnh giáp cánh bên trái; mép phải là đường giữa lưng
function Shell() {
  return (
    <>
      <path className="gg-rig__armor" d="M119 68C97 68 80 86 80 110c0 22 16 40 39 44Z" />
      <path className="gg-rig__trim" d="M119 68C99 70 86 86 86 108c0 18 12 34 33 40" />
      <path className="gg-rig__panel" d="M108 82c-10 6-16 16-16 28M110 120c-6 6-8 14-6 20" />
      <path className="gg-rig__stud" d="m100 96 4 4-4 4-4-4ZM98 126l3 3-3 3-3-3Z" />
    </>
  );
}

function BeetleRig({ open = false, className = "" }) {
  return (
    <svg
      viewBox="0 0 240 160"
      className={`gg-rig ${className}`}
      data-open={open || undefined}
      aria-hidden="true"
      focusable="false"
    >
      <g className="gg-rig__bob">
        <g className="gg-rig__wings">
          <g className="gg-rig__wing gg-rig__wing--l">
            <Wing />
          </g>
          <g className="gg-rig__wing gg-rig__wing--r">
            <g transform="translate(240 0) scale(-1 1)">
              <Wing />
            </g>
          </g>
        </g>

        <g className="gg-rig__legs">
          <Legs />
          <g transform="translate(240 0) scale(-1 1)">
            <Legs />
          </g>
        </g>

        <g className="gg-rig__shell gg-rig__shell--l">
          <Shell />
        </g>
        <g className="gg-rig__shell gg-rig__shell--r">
          <g transform="translate(240 0) scale(-1 1)">
            <Shell />
          </g>
        </g>

        {/* Khiên ngực với lõi năng lượng */}
        <g className="gg-rig__thorax">
          <path className="gg-rig__armor" d="M88 60c2-14 16-24 32-24s30 10 32 24l-10 12H98Z" />
          <path className="gg-rig__trim" d="M94 60c4-10 14-17 26-17s22 7 26 17" />
          <path className="gg-rig__core" d="m120 50 8 9-8 9-8-9Z" />
        </g>

        {/* Đầu và mắt thấu kính */}
        <g className="gg-rig__head">
          <path className="gg-rig__plate" d="m104 40 16-12 16 12-4 8h-24Z" />
          <path className="gg-rig__eye" d="m104 41 9-3 2 7-9 2ZM136 41l-9-3-2 7 9 2Z" />
        </g>

        {/* Sừng chẻ đôi */}
        <g className="gg-rig__horn">
          <path className="gg-rig__plate" d="M115 32c-2-12 0-22 8-30l5 3c-5 7-6 16-3 27Z" />
          <path className="gg-rig__plate" d="M121 14c6-4 12-5 18-3l-1 5c-5-1-10 0-14 3Z" />
          <path className="gg-rig__spark" d="M123 6c-4 7-5 15-3 24" />
        </g>
      </g>
    </svg>
  );
}

export default BeetleRig;
