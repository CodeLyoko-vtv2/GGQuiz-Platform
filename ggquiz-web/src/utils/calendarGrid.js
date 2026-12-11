/**
 * Dùng chung cho lịch nhỏ và chế độ xem Năm của Thời khóa biểu (tuần bắt đầu từ T2).
 * Mọi ngày ở đây là wall date (xem utils/zonedTime), đọc bằng getUTC*.
 */
export const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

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
