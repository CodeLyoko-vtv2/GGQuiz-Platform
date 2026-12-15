import BatMascot from "../ai/BatMascot";
import BeetleRig from "./BeetleRig";
import CompanionAccessory from "./CompanionAccessory";
import { lookOf } from "../../domain/companionLook";

/**
 * Hình một trợ thủ. `art`: "bat" | "beetle" | "beast" (hợp thể: giáp trùng mang cánh dơi).
 * `state` là tư thế của dơi (xem BatMascot); `open` bật giáp (Cast Off).
 * `companion` (tùy chọn) quyết định dáng vẻ: cấp càng cao càng to, sao đổi bảng màu, Cường hóa tỏa hào quang.
 * `accessory`: mã phụ kiện trang trí đang đeo (domain/cosmetics.js).
 */
function CompanionArt({ art = "bat", state = "idle", carrying = false, open = false, companion, accessory, className = "" }) {
  const look = lookOf(companion);
  const armorOpen = open || state === "fly" || look.charged;
  return (
    <span
      className={`gg-companion gg-companion--${art} ${className}`}
      data-state={state}
      data-tier={look.tier}
      data-charged={look.charged || undefined}
      style={look.scale ? { "--pet-scale": look.scale } : undefined}
      aria-hidden="true"
    >
      {look.charged ? <span className="gg-companion__aura" /> : null}
      <span className="gg-companion__body">
        {art === "bat" ? <BatMascot state={state} carrying={carrying} className="h-full w-full" /> : null}
        {art === "beetle" ? <BeetleRig open={armorOpen} className="h-full w-full" /> : null}
        {art === "beast" ? (
          <>
            <span className="gg-companion__wings">
              <BatMascot state={state} className="h-full w-full" />
            </span>
            <BeetleRig open={armorOpen} className="gg-companion__core h-full w-full" />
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
