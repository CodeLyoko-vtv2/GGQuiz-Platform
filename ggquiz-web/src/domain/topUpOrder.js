// Đơn nạp GGCoin bằng chuyển khoản VietQR (backend services/sepayTopUpService.js): trạng thái và đồng hồ đếm ngược.
// Thuần túy, không phụ thuộc i18n (tên trạng thái hiển thị nằm ở domain/payment.js).

/** Web hỏi lại trạng thái đơn mỗi 3 giây cho tới khi đơn có kết quả. */
export const TOP_UP_POLL_MS = 3000;

export const TOP_UP_PENDING = "PENDING";

/** Đơn đã có kết quả cuối (đã trả, hết hạn, hủy) thì không cần hỏi nữa. */
export const isFinalTopUpStatus = (status) => status !== TOP_UP_PENDING;

/** Số giây còn lại tới `expiresAt` (không âm). `now` là mili giây. */
export function secondsLeft(expiresAt, now) {
  const end = new Date(expiresAt).getTime();
  return Number.isFinite(end) ? Math.max(0, Math.ceil((end - now) / 1000)) : 0;
}

/** "mm:ss" (phút có thể lớn hơn 59). */
export function formatCountdown(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  return `${String(minutes).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Trạng thái hiển thị: đơn chờ mà đồng hồ đã về 0 thì coi như hết hạn ngay, không đợi lần hỏi kế tiếp. */
export function displayStatus(order, now) {
  if (!order) return TOP_UP_PENDING;
  return order.status === TOP_UP_PENDING && secondsLeft(order.expiresAt, now) === 0 ? "EXPIRED" : order.status;
}

/** Đơn còn chờ và chưa hết hạn thì mở lại được mã QR từ lịch sử. */
export const canResume = (order, now) => displayStatus(order, now) === TOP_UP_PENDING;
