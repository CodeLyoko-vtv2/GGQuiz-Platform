/**
 * Dơi cơ khí canh cuộn Trợ thủ linh thú (nhân vật riêng của GGQuiz). Cánh trái và phải là hai <g> độc lập,
 * xoay quanh khớp vai; chuyển động đặt theo `data-state` trong styles/assistantScroll.css.
 *   state: "idle" | "fly" | "brake" | "busy" | "cheer" | "tap"
 *   carrying: đang ngậm cuộn (lúc bay vào và bay đi)
 */

// Cánh trái, khớp vai tại (99, 56): xương vàng ở mép trên, màng carbon chia ba lưỡi như biểu trưng GG
function Wing() {
  return (
    <>
      <path className="gg-bat__membrane" d="M101 48 72 23 5 13l33 25-28 15 37 7-19 21 37-12-2 22 37-24Z" />
      <path className="gg-bat__trace" d="M72 27 16 52M72 27 31 77M72 27 64 86" />
      <path className="gg-bat__node" d="m42 40 4 4-4 4-4-4ZM50 52l4 4-4 4-4-4ZM68 55l4 4-4 4-4-4Z" />
      <path className="gg-bat__bone" d="M102 50 72 25 6 14" />
      <path className="gg-bat__claw" d="m66 23 9-15 7 21Z" />
      <path className="gg-bat__joint" d="m72 19 6 6-6 6-6-6Z" />
    </>
  );
}

function BatMascot({ state = "idle", carrying = false, className = "" }) {
  return (
    <svg
      viewBox="0 0 240 128"
      className={`gg-bat ${className}`}
      data-state={state}
      aria-hidden="true"
      focusable="false"
    >
      <g className="gg-bat__bob">
        <g className="gg-bat__wing gg-bat__wing--left">
          <Wing />
        </g>
        <g className="gg-bat__wing gg-bat__wing--right">
          <g transform="translate(240 0) scale(-1 1)">
            <Wing />
          </g>
        </g>

        {/* Cuộn đang ngậm: trục thư (Fantasy) hoặc ống dữ liệu (Valorant), CSS chọn một */}
        {carrying ? (
          <>
            <g className="gg-bat__cargo gg-bat__cargo--scroll">
              <rect className="gg-bat__paper" x="90" y="92" width="60" height="18" rx="3" />
              <path className="gg-bat__ink" d="M100 99h40M106 104h28" />
              <rect className="gg-bat__wood" x="82" y="89" width="9" height="24" rx="4" />
              <rect className="gg-bat__wood" x="149" y="89" width="9" height="24" rx="4" />
            </g>
            <g className="gg-bat__cargo gg-bat__cargo--holo">
              <path className="gg-bat__capsule" d="M86 93h68l8 9-8 9H86l-8-9Z" />
              <path className="gg-bat__beam" d="M90 102h60" />
              <path className="gg-bat__node" d="m86 98 4 4-4 4-4-4ZM154 98l4 4-4 4-4-4Z" />
            </g>
          </>
        ) : null}

        {/* Tai lưỡi vát */}
        <path className="gg-bat__plate" d="M101 44 87 5l27 22ZM139 44l14-39-27 22Z" />
        <path className="gg-bat__shade" d="m102 36-8-22 15 13ZM138 36l8-22-15 13Z" />

        {/* Đầu lục giác bọc giáp */}
        <path className="gg-bat__head" d="M105 26h30l18 18-7 26-26 18-26-18-7-26Z" />
        <path className="gg-bat__plate" d="M105 26h30l12 13-17 4-10-7-10 7-17-4Z" />
        <path className="gg-bat__shade" d="m112 29 8 5 8-5-8 2Z" />

        {/* Mắt thấu kính xếch */}
        <g className="gg-bat__eyes">
          <path className="gg-bat__eye" d="m95 46 22 10-5 9-13-4Z" />
          <path className="gg-bat__eye" d="m145 46-22 10 5 9 13-4Z" />
          <path className="gg-bat__glint" d="m100 51 10 5M140 51l-10 5" />
        </g>

        {/* Lõi năng lượng và hàm */}
        <path className="gg-bat__core" d="m120 61 6 7-6 7-6-7Z" />
        <path className="gg-bat__shade" d="M106 76h28l-7 7h-14Z" />
        <path className="gg-bat__fang" d="m108 79 5 17 6-15ZM132 79l-5 17-6-15Z" />
      </g>
    </svg>
  );
}

export default BatMascot;
