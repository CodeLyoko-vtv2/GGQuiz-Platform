import BatMascot from "../ai/BatMascot";
import MechaRig from "./mecha/MechaRig";
import GattaiRobot from "./gattai/GattaiRobot";
import CompanionAccessory from "./CompanionAccessory";
import { lookOf } from "../../domain/companionLook";
import { composeFusion, isMecha } from "../../domain/mechaFusion";

/**
 * Hình một Siêu thú. `art`: "bat" (dơi cơ khí), mã một loài cơ giáp ("thanh-giap", "su-tu"...;
 * "beetle" là tên cũ của "thanh-giap"), "gattai" (Siêu Robot 5 vị trí, loài theo thứ tự vị trí trong
 * `species` hoặc `companion.fusedFrom`) hoặc "beast" (hợp thể cũ).
 * Hợp thể ghép bộ phận của các loài trong `companion.fusedFrom` (hoặc `species` khi chưa có Siêu thú,
 * như lúc diễn Gattai) theo domain/mechaFusion.js; có dơi thì thêm đôi cánh dơi phía sau.
 * `state` là tư thế của dơi (xem BatMascot); `open` bật giáp (Cast Off).
 * `companion` (tùy chọn) quyết định dáng vẻ: cấp càng cao càng to, sao đổi bảng màu, Cường hóa tỏa hào quang.
 * `accessory`: mã phụ kiện trang trí đang đeo (domain/cosmetics.js).
 */
function CompanionArt({
  art = "bat",
  state = "idle",
  carrying = false,
  open = false,
  companion,
  species,
  accessory,
  className = "",
}) {
  const look = lookOf(companion);
  const armorOpen = open || state === "fly" || look.charged;
  const kind = art === "beetle" ? "thanh-giap" : art;
  const parts = species || companion?.fusedFrom || ["huyet-doi", "thanh-giap"];
  const fusion = kind === "beast" ? composeFusion(parts) || composeFusion(["thanh-giap"]) : null;
  const batWings = kind === "beast" && parts.includes("huyet-doi");
  return (
    <span
      className={`gg-companion gg-companion--${["bat", "beast", "gattai"].includes(kind) ? kind : "mecha"} ${className}`}
      data-state={state}
      data-tier={look.tier}
      data-charged={look.charged || undefined}
      style={look.scale ? { "--pet-scale": look.scale } : undefined}
      aria-hidden="true"
    >
      {look.charged ? <span className="gg-companion__aura" /> : null}
      <span className="gg-companion__body">
        {kind === "bat" ? <BatMascot state={state} carrying={carrying} className="h-full w-full" /> : null}
        {isMecha(kind) ? <MechaRig species={kind} open={armorOpen} className="h-full w-full" /> : null}
        {kind === "gattai" ? <GattaiRobot species={parts} open={armorOpen} className="h-full w-full" /> : null}
        {fusion ? (
          <>
            {batWings ? (
              <span className="gg-companion__wings">
                <BatMascot state={state} className="h-full w-full" />
              </span>
            ) : null}
            <MechaRig species={fusion.core} slots={fusion.slots} open={armorOpen} className="gg-companion__core h-full w-full" />
          </>
        ) : null}
        {accessory ? (
          <span className="gg-acc-slot" data-acc={accessory}>
            <CompanionAccessory id={accessory} />
          </span>
        ) : null}
      </span>
    </span>
  );
}

export default CompanionArt;
