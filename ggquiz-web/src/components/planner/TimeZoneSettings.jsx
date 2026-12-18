import { useState } from "react";
import useTimeZone from "../../hooks/useTimeZone";
import { setManualTimeZone } from "../../utils/timeZonePreference";
import { timeZoneOption } from "../../utils/timeZoneList";
import TimeZoneSelect from "./TimeZoneSelect";
import { t } from "../../i18n";

function Choice({ checked, onSelect, title, children }) {
  return (
    <div className={`border p-3 ${checked ? "border-gg-accent" : "border-gg-border"}`}>
      <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-gg-text">
        <input
          type="radio"
          name="time-zone-mode"
          checked={checked}
          onChange={onSelect}
          className="accent-indigo-600"
        />
        {title}
      </label>
      <div className="mt-1.5 pl-6">{children}</div>
    </div>
  );
}

/** Mục "Múi giờ hiển thị" trong Cài đặt lịch; chọn là áp dụng ngay. */
function TimeZoneSettings() {
  const { timeZone, manual, device } = useTimeZone();
  // Độ lệch đổi theo mùa nên tính tại thời điểm mở trang
  const [now] = useState(() => Date.now());

  return (
    <section aria-labelledby="time-zone-heading" className="mt-8 border-t border-gg-border pt-6">
      <h2 id="time-zone-heading" className="text-base font-extrabold text-gg-text">
        {t("Múi giờ hiển thị")}
      </h2>
      <p className="mt-1 text-sm text-gg-muted">
        {t("Áp dụng ngay cho Đồng hồ thời không. Sự kiện lặp lại vẫn giữ đúng giờ ở múi giờ lúc tạo.")}
      </p>

      <div className="mt-3 space-y-2">
        <Choice checked={!manual} onSelect={() => setManualTimeZone("")} title={t("Tự động theo thiết bị")}>
          <p className="text-sm text-gg-muted">{timeZoneOption(device, now).label}</p>
        </Choice>
        <Choice
          checked={Boolean(manual)}
          onSelect={() => setManualTimeZone(timeZone)}
          title={t("Chọn thủ công")}
        >
          <TimeZoneSelect
            value={timeZone}
            onChange={setManualTimeZone}
            now={now}
            disabled={!manual}
            ariaLabel={t("Múi giờ")}
          />
        </Choice>
      </div>
    </section>
  );
}

export default TimeZoneSettings;
