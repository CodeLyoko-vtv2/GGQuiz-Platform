import BatMascot from "../ai/BatMascot";

const BEETLE = "/companions/thanh-giap-trung";

/** Giáp trùng: ảnh, lõi đỏ nhấp nháy trên lưng và tia plasma chạy dọc sừng. */
function Beetle({ open }) {
  return (
    <span className="gg-beetle" data-open={open || undefined}>
      <img className="gg-beetle__body" src={`${BEETLE}/${open ? "cast-off" : "idle"}.png`} alt="" draggable={false} />
      <span className="gg-beetle__core" />
      <svg className="gg-beetle__bolt" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M58 52 66 62 62 66 74 74 70 79 86 90" />
        <path d="M66 50 70 58 79 60 77 68 92 86" />
      </svg>
    </span>
  );
}

/**
 * Hình một trợ thủ. `art`: "bat" | "beetle" | "beast" (hợp thể: giáp trùng mang cánh dơi).
 * `state` là tư thế của dơi (xem BatMascot); `open` bật giáp (Cast Off).
 */
function CompanionArt({ art = "bat", state = "idle", carrying = false, open = false, className = "" }) {
  return (
    <span className={`gg-companion gg-companion--${art} ${className}`} data-state={state} aria-hidden="true">
      {art === "bat" ? <BatMascot state={state} carrying={carrying} className="h-full w-full" /> : null}
      {art === "beetle" ? <Beetle open={open || state === "fly"} /> : null}
      {art === "beast" ? (
        <>
          <span className="gg-companion__wings">
            <BatMascot state={state} className="h-full w-full" />
          </span>
          <Beetle open={open || state === "fly"} />
        </>
      ) : null}
    </span>
  );
}

export default CompanionArt;
