// Hai lựa chọn cookie quảng cáo, dùng chung cho banner đồng ý và Cài đặt → Bảo mật. `current` được đánh dấu.
import { Check } from "lucide-react";
import { AD_CONSENTS, consentLabel } from "./adConsent";

function ConsentChoices({ current = null, onChoose }) {
  return (
    <div className="flex flex-wrap gap-2">
      {AD_CONSENTS.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={() => onChoose(value)}
          className={`${value === "all" ? "gg-btn-primary" : "gg-btn"} gap-1 px-3 py-1.5 text-xs`}
        >
          {current === value ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
          {consentLabel(value)}
        </button>
      ))}
    </div>
  );
}

export default ConsentChoices;
