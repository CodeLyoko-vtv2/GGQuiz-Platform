/**
 * Dùng chung cho lịch nhỏ và chế độ xem Năm của Thời khóa biểu (tuần bắt đầu từ T2).
 * Mọi ngày ở đây là wall date (xem utils/zonedTime), đọc bằng getUTC*.
 */
import { getLocale, intlLocale, msg } from "../i18n";

// Nơi hiển thị gọi t()
export const WEEKDAYS = [msg("T2"), msg("T3"), msg("T4"), msg("T5"), msg("T6"), msg("T7"), msg("CN")];

/** "Tháng 9, 2026"; `year` bỏ trống thì chỉ có tên tháng. `month` tính từ 0. */
export function monthTitle(month, year) {
  if (getLocale() === "vi") return year ? `Tháng ${month + 1}, ${year}` : `Tháng ${month + 1}`;
  return new Intl.DateTimeFormat(intlLocale(), {
    month: "long",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year || 2000, month, 1)));
}

export function sameDay(a, b) {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

/** 42 ô (6 tuần) của một tháng, gồm cả ngày thừa của tháng trước và sau. */
export function monthCells(year, month) {
  const mondayBased = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  return Array.from(
    { length: 42 },
    (_, i) => new Date(Date.UTC(year, month, 1 - mondayBased + i))
  );
}
