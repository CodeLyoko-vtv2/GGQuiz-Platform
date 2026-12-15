import { useState } from "react";
import { Check } from "lucide-react";
import { FUSION, FUSION_NAME, companionArt } from "../../domain/companions";
import { t } from "../../i18n";
import Coin from "../rewards/Coin";
import CompanionArt from "./CompanionArt";

/** Chọn 2 đến 5 trợ thủ đang sở hữu để hợp thể. */
function FusionTab({ companions, ggCoin, busy, onFuse }) {
  const [picked, setPicked] = useState([]);
  const owned = new Set(companions.map((item) => item.id));
  const selected = picked.filter((id) => owned.has(id));

  if (companions.length < FUSION.min) {
    return (
      <p className="text-sm text-gg-muted">{t("Cần sở hữu ít nhất {min} trợ thủ để dung hợp.", { min: FUSION.min })}</p>
    );
  }

  const toggle = (id) =>
    setPicked((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id].slice(-FUSION.max)
    );

  return (
    <div className="space-y-3">
      <p className="text-sm text-gg-muted">
        {t("Hợp thể thành {name}: gộp mọi lĩnh vực, lấy cấp và sao cao nhất, cộng dồn hạn mức hỏi. Các trợ thủ nguyên liệu sẽ biến mất.", { name: FUSION_NAME })}
      </p>
      <div className="flex flex-wrap gap-2">
        {companions.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected.includes(item.id)}
            onClick={() => toggle(item.id)}
            className="gg-fuse-pick"
          >
            <CompanionArt art={companionArt(item)} companion={item} className="h-12 w-20" />
            <span className="text-xs font-bold">{item.name}</span>
            {selected.includes(item.id) ? <Check className="gg-fuse-pick__check h-4 w-4" /> : null}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={busy || selected.length < FUSION.min || ggCoin < FUSION.price}
        onClick={() => onFuse(selected)}
        className="gg-btn-primary gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
      >
        {t("Dung hợp")} <Coin className="h-4 w-4" /> {FUSION.price}
      </button>
    </div>
  );
}

export default FusionTab;
