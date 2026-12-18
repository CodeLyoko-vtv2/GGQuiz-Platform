import { GATTAI_SLOTS } from "../../../domain/gattai";
import { mechaModel } from "../mecha/models";
import { Part, RigDefs, Shapes } from "../mecha/MechaRig";
import useRigIds from "../mecha/useRigIds";
import { ARM, BAT_PARTS, CHASSIS, LEG, MOUNTS } from "./robotParts";

const MIRROR = "translate(240 0) scale(-1 1)";

/** Bộ phận của một loài: rig cơ giáp lấy từ models.js, Huyết Dơi dùng bản tóm gọn. */
const partsOf = (species) => (species === "huyet-doi" ? BAT_PARTS : mechaModel(species).parts);

/** Đặt một bộ phận mượn (khung gốc 240×128) vào chỗ `mount` trên robot. */
const mountAt = ({ at, scale, anchor }) =>
  `translate(${at[0]} ${at[1]}) scale(${scale}) translate(${-anchor[0]} ${-anchor[1]})`;

/** Một nửa trái (side) của một bộ phận, đặt vào chỗ `mount`. */
function Half({ part, mount }) {
  if (!part?.side) return null;
  return (
    <g transform={mountAt(mount)}>
      <Shapes list={part.base} />
      <Shapes list={part.side} />
    </g>
  );
}

/** Tay phải (hoặc trái khi `mirrored`): khung tay của robot + giáp vai của loài lắp vào. */
function Arm({ species, side }) {
  const content = (
    <>
      <Shapes list={ARM} />
      <Half part={partsOf(species).shell} mount={MOUNTS.shoulder} />
    </>
  );
  return (
    <g className={`gg-gr__part gg-gr__arm gg-gr__arm--${side}`} data-sp={species} data-slot={side === "r" ? "rightArm" : "leftArm"}>
      {side === "r" ? content : <g transform={MIRROR}>{content}</g>}
    </g>
  );
}

function Leg({ species, side }) {
  const content = (
    <>
      <Shapes list={LEG} />
      <Half part={partsOf(species).legs} mount={MOUNTS.foot} />
    </>
  );
  return (
    <g className={`gg-gr__part gg-gr__leg gg-gr__leg--${side}`} data-sp={species} data-slot={side === "r" ? "rightLeg" : "leftLeg"}>
      {side === "r" ? content : <g transform={MIRROR}>{content}</g>}
    </g>
  );
}

/**
 * Siêu Robot hợp thể: mỗi vị trí mang bộ phận và bảng màu của Siêu thú lắp vào đó.
 * `species`: mảng loài theo thứ tự GATTAI_SLOTS (đầu, tay phải, tay trái, chân phải, chân trái);
 * thiếu vị trí nào thì vị trí đó để trống (dùng ở bảng chọn khi chưa lắp đủ).
 * `ghost`: vẽ mờ các vị trí còn trống. `open`: bung cánh (Cast Off).
 */
function GattaiRobot({ species = [], open = false, ghost = false, className = "" }) {
  const { uid, style } = useRigIds();
  const slot = Object.fromEntries(GATTAI_SLOTS.map((name, index) => [name, species[index] || null]));
  const commander = slot.head || species.find(Boolean) || "thanh-giap";
  const headParts = slot.head ? partsOf(slot.head) : null;
  return (
    <svg
      viewBox="0 0 240 128"
      className={`gg-rig gg-gattai-robot ${className}`}
      data-sp={commander}
      data-open={open || undefined}
      data-ghost={ghost || undefined}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <RigDefs uid={uid} />
      <g className="gg-rig__bob">
        {headParts?.wings ? (
          <g className="gg-gr__wings" data-sp={slot.head}>
            <g className="gg-rig__wings" data-sp={slot.head}>
              <Part part={headParts.wings} />
            </g>
          </g>
        ) : null}

        {[
          ["rightLeg", "r"],
          ["leftLeg", "l"],
        ].map(([name, side]) =>
          slot[name] ? (
            <Leg key={name} species={slot[name]} side={side} />
          ) : ghost ? (
            <g key={name} className="gg-gr__socket" transform={side === "l" ? MIRROR : undefined}>
              <Shapes list={LEG} />
            </g>
          ) : null
        )}

        <g className="gg-gr__torso" data-sp={commander}>
          <Shapes list={CHASSIS.back} />
          <Shapes list={CHASSIS.front} />
        </g>

        {[
          ["rightArm", "r"],
          ["leftArm", "l"],
        ].map(([name, side]) =>
          slot[name] ? (
            <Arm key={name} species={slot[name]} side={side} />
          ) : ghost ? (
            <g key={name} className="gg-gr__socket" transform={side === "l" ? MIRROR : undefined}>
              <Shapes list={ARM} />
            </g>
          ) : null
        )}

        {headParts ? (
          <g className="gg-gr__part gg-gr__head" data-sp={slot.head} data-slot="head">
            <g transform={mountAt(MOUNTS.helmet)}>
              <Part part={headParts.head} />
              <Part part={headParts.horn} />
            </g>
          </g>
        ) : ghost ? (
          <path className="gg-gr__socket gg-rig__metal" d="M108 6h24l6 14-6 16h-24l-6-16Z" />
        ) : null}
      </g>
    </svg>
  );
}

export default GattaiRobot;
