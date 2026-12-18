import { t } from "../i18n";

/** Thời gian còn lại dạng chữ: "6 ngày 3 giờ", "5 giờ 20 phút", "12 phút". */
export function remainingLabel(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days) return t("{days} ngày {hours} giờ", { days, hours });
  if (hours) return t("{hours} giờ {minutes} phút", { hours, minutes: minutes % 60 });
  return t("{minutes} phút##countdown", { minutes });
}

/** Đồng hồ đếm ngược "hh:mm:ss" (giờ có thể lớn hơn 24). */
export function clockLabel(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}
