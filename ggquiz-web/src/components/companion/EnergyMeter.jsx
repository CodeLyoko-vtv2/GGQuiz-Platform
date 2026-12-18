import { Zap } from "lucide-react";
import { t } from "../../i18n";

const minutesOf = (ms) => Math.max(1, Math.ceil((ms || 0) / 60000));

/**
 * Năng lượng trò chuyện của Siêu thú: "18/30", thời gian hồi điểm kế tiếp / hồi đầy, và số câu đã trả lời hôm nay
 * so với mức chặn trong ngày. `companion` là bản tổng quan (energy, limits, usage, unlimited).
 */
function EnergyMeter({ companion, compact = false }) {
  if (companion.unlimited) {
    return <p className="text-sm font-bold text-gg-text">{t("Đang cường hóa: năng lượng không giới hạn.")}</p>;
  }
  const energy = companion.energy || { current: companion.limits?.day ?? 0, max: companion.limits?.day ?? 0 };
  const ratio = energy.max ? Math.min(1, energy.current / energy.max) : 0;
  const used = companion.usage?.today ?? 0;
  const cap = companion.limits?.cap;
  const sleeping = energy.current < 1;
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <p className="flex items-center justify-between gap-2 text-xs font-semibold text-gg-muted">
        <span className="inline-flex items-center gap-1">
          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          {t("Năng lượng")}
        </span>
        <span className="font-mono">
          {energy.current}/{energy.max}
        </span>
      </p>
      <div className="gg-quota gg-quota--energy" data-low={ratio < 0.2 || undefined}>
        <span style={{ width: `${ratio * 100}%` }} />
      </div>
      <p className="text-xs text-gg-muted">
        {sleeping
          ? t("Đang ngủ, tỉnh dậy sau khoảng {minutes} phút.", { minutes: minutesOf(energy.nextInMs) })
          : energy.current >= energy.max
            ? t("Đầy năng lượng.")
            : t("Hồi 1 điểm sau khoảng {minutes} phút, đầy sau khoảng {full} phút.", {
                minutes: minutesOf(energy.nextInMs),
                full: minutesOf(energy.fullInMs),
              })}
        {cap && !compact ? ` ${t("Hôm nay đã trả lời {used}/{cap} câu.", { used, cap })}` : ""}
      </p>
    </div>
  );
}

export default EnergyMeter;
