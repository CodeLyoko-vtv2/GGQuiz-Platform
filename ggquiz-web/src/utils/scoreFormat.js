/** Điểm quy đổi, trọng số: luôn 2 chữ số thập phân (2.5 → "2.50"). */
export function formatPoints(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2) : "0.00";
}

/** Điểm chấm thang 10, viết gọn (7.50 → "7.5"). Chưa chấm thì hiện "—". */
export function formatTen(value) {
  if (value === null || value === undefined || value === "") return "—";
  return String(Math.round(Number(value) * 100) / 100);
}
