// Quả trứng Siêu thú theo bậc: cùng một hình, khác màu và ánh sáng (styles/shop.css, .gg-egg).
import { ITEM_ART } from "../../domain/shop";

function EggArt({ tier = "common", className = "", glow = false }) {
  return (
    <span className={`gg-egg ${className}`} data-tier={tier} data-glow={glow || undefined}>
      <img src={ITEM_ART.egg} alt="" draggable={false} />
    </span>
  );
}

export default EggArt;
