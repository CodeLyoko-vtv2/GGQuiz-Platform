import useRigIds from "./useRigIds";
import { mechaModel } from "./models";

/**
 * Bộ máy vẽ linh thú cơ giáp: mọi loài dùng chung phần này, bản vẽ riêng của từng loài chỉ là dữ liệu
 * (models.js). Bộ máy lo những gì chung cho cả dàn:
 *   - chất liệu kim loại nhiều lớp: mỗi hình armor / accent / metal / plate / gem có thêm một lớp ánh kim
 *     (gradient sáng - đường chân trời chrome - tối, `--rig-sheen`) phủ lên màu của loài;
 *   - mắt thấu kính đồng tâm (`lens`): hốc tối, tròng màu, bóng cầu (`--rig-lens`), vành, mống xoay, đồng tử, ánh;
 *   - khe bộ phận <g className="gg-rig__…" data-sp> để CSS diễn hoạt (thở, vỗ cánh, chớp mắt, nhịp lõi),
 *     đổi màu theo loài / sao và tháo lắp khi hợp thể (Gattai).
 * Nửa lật gương là <g transform> không tên (transform-box chỉ đặt trên bộ phận có tên).
 *
 * `species`: loài (mọi khe của loài đó). `slots`: khi hợp thể, { [khe]: loài góp bộ phận đó }
 * (domain/mechaFusion.js); mỗi khe mang data-sp của loài góp nên giữ bảng màu của loài ấy.
 * `open`: bật giáp (Cast Off): giáp vai lật ra, cánh bung rộng và rung.
 */
const DEFAULT_ORDER = ["wings", "horn", "legs", "shell", "thorax", "head"];
const MIRROR = "translate(240 0) scale(-1 1)";
const SHEENED = new Set(["armor", "accent", "metal", "plate", "gem"]);

/** Mắt thấu kính: các vòng đồng tâm co theo bán kính nên mắt to hay nhỏ đều giữ đúng tỷ lệ. */
function Lens({ cx, cy, r, tilt = 0, squash = 1 }) {
  const ring = Math.max(0.7, r * 0.09);
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${tilt}) scale(1 ${squash})`}>
      <g className="gg-rig__lens">
        <circle className="gg-rig__socket" r={r + 2.2} />
        <circle className="gg-rig__eye" r={r} />
        <circle className="gg-rig__lensshade" r={r} />
        <circle className="gg-rig__ring" r={r * 0.78} strokeWidth={ring} />
        <circle className="gg-rig__iris" r={r * 0.52} strokeWidth={ring * 1.3} strokeDasharray={`${r * 0.42} ${r * 0.2}`} />
        <circle className="gg-rig__ring" r={r * 0.3} strokeWidth={ring} />
        <circle className="gg-rig__pupil" r={r * 0.14} />
        <ellipse className="gg-rig__glint" cx={-r * 0.36} cy={-r * 0.42} rx={r * 0.3} ry={r * 0.16} transform="rotate(-32)" />
      </g>
    </g>
  );
}

export function Shapes({ list = [] }) {
  return list.map(([kind, value], index) => {
    if (kind === "lens") return <Lens key={index} {...value} />;
    return (
      <g key={index}>
        <path className={`gg-rig__${kind}`} d={value} />
        {SHEENED.has(kind) ? <path className="gg-rig__sheen" d={value} /> : null}
      </g>
    );
  });
}

/** Một bộ phận: `base` (giữa, nằm dưới), `side` (nửa trái rồi lật sang phải), `center` (giữa, nằm trên). */
export function Part({ part }) {
  if (!part) return null;
  return (
    <>
      <Shapes list={part.base} />
      {part.side ? (
        <>
          <Shapes list={part.side} />
          <g transform={MIRROR}>
            <Shapes list={part.side} />
          </g>
        </>
      ) : null}
      <Shapes list={part.center} />
    </>
  );
}

// Cánh và giáp vai tách hai nửa thành hai nhóm có tên để xoay quanh khớp vai / tháo lắp riêng
const SPLIT = {
  wings: ["gg-rig__wing gg-rig__wing--l", "gg-rig__wing gg-rig__wing--r"],
  shell: ["gg-rig__shell gg-rig__shell--l", "gg-rig__shell gg-rig__shell--r"],
};

function Slot({ slot, species }) {
  const part = mechaModel(species).parts[slot];
  if (!part) return null;
  const split = SPLIT[slot];
  if (!split) {
    return (
      <g className={`gg-rig__${slot}`} data-sp={species}>
        <Part part={part} />
      </g>
    );
  }
  return (
    <g className={`gg-rig__${slot}`} data-sp={species}>
      <Shapes list={part.base} />
      <g className={split[0]}>
        <Shapes list={part.side} />
      </g>
      <g className={split[1]}>
        <g transform={MIRROR}>
          <Shapes list={part.side} />
        </g>
      </g>
      <Shapes list={part.center} />
    </g>
  );
}

/** Ánh kim và bóng cầu thấu kính dùng chung (MechaRig, GattaiRobot). */
export function RigDefs({ uid }) {
  return (
    <defs>
      {/* Ánh kim: sáng trên đỉnh, "đường chân trời" chrome ở giữa, tối dần xuống dưới */}
      <linearGradient id={`${uid}s`} x1="0.3" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="0.3" stopColor="#fff" stopOpacity="0.12" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.52" stopColor="#000" stopOpacity="0.12" />
        <stop offset="1" stopColor="#000" stopOpacity="0.4" />
      </linearGradient>
      {/* Bóng cầu của thấu kính: lõi sáng, viền tối */}
      <radialGradient id={`${uid}l`} cx="0.42" cy="0.4" r="0.62">
        <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
        <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.7" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.55" />
      </radialGradient>
    </defs>
  );
}

function MechaRig({ species = "thanh-giap", slots = null, open = false, className = "" }) {
  const { uid, style } = useRigIds();
  const order = mechaModel(species).order || DEFAULT_ORDER;
  const donorOf = (slot) => slots?.[slot] || species;
  return (
    <svg
      viewBox="0 0 240 128"
      className={`gg-rig ${className}`}
      data-sp={species}
      data-open={open || undefined}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <RigDefs uid={uid} />
      <g className="gg-rig__bob">
        {order.map((slot) => (
          <Slot key={slot} slot={slot} species={donorOf(slot)} />
        ))}
      </g>
    </svg>
  );
}

export default MechaRig;
