import { useState } from "react";
import useTimeZone from "../../hooks/useTimeZone";
import { COMMON_TIME_ZONES, setManualTimeZone } from "../../utils/timeZonePreference";
import { offsetLabel } from "../../utils/zonedTime";

const nameWithOffset = (zone, now) => `${zone} (${offsetLabel(zone, now)})`;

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

  const options =
    !manual || COMMON_TIME_ZONES.some((item) => item.id === manual)
      ? COMMON_TIME_ZONES
      : [...COMMON_TIME_ZONES, { id: manual, label: "Đã chọn" }];

  return (
    <section aria-labelledby="time-zone-heading" className="mt-8 border-t border-gg-border pt-6">
      <h2 id="time-zone-heading" className="text-base font-extrabold text-gg-text">
        Múi giờ hiển thị
      </h2>
      <p className="mt-1 text-sm text-gg-muted">
        Áp dụng ngay cho Thời khóa biểu. Sự kiện lặp lại vẫn giữ đúng giờ ở múi giờ lúc tạo.
      </p>

      <div className="mt-3 space-y-2">
        <Choice checked={!manual} onSelect={() => setManualTimeZone("")} title="Tự động theo thiết bị">
          <p className="text-sm text-gg-muted">{nameWithOffset(device, now)}</p>
        </Choice>
        <Choice
          checked={Boolean(manual)}
          onSelect={() => setManualTimeZone(timeZone)}
          title="Chọn thủ công"
        >
          <select
            value={timeZone}
            onChange={(event) => setManualTimeZone(event.target.value)}
            disabled={!manual}
            aria-label="Múi giờ"
            className="w-full border border-gg-border px-3 py-2 text-sm outline-none focus:border-gg-accent disabled:opacity-50"
          >
            {/* Thiết bị ở múi ngoài danh sách thì ô đang tắt vẫn phải hiện đúng tên */}
            {options.some((item) => item.id === timeZone) ? null : (
              <option value={timeZone}>{nameWithOffset(timeZone, now)}</option>
            )}
            {options.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} — {nameWithOffset(item.id, now)}
              </option>
            ))}
          </select>
        </Choice>
      </div>
    </section>
  );
}

export default TimeZoneSettings;
