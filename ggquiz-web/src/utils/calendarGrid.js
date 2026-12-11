/** Dùng chung cho lịch nhỏ và chế độ xem Năm của Thời khóa biểu (tuần bắt đầu từ T2). */
export const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** 42 ô (6 tuần) của một tháng, gồm cả ngày thừa của tháng trước và sau. */
export function monthCells(year, month) {
  const mondayBased = (new Date(year, month, 1).getDay() + 6) % 7;
  return Array.from(
    { length: 42 },
    (_, i) => new Date(year, month, 1 - mondayBased + i)
  );
}
