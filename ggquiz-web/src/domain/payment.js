// Trạng thái đơn nạp GGCoin (backend services/paymentService.js) và cách đi tới trang thanh toán.
import { msg } from "../i18n";

export const ORDER_STATUS = {
  pending: { label: msg("Chờ thanh toán"), tone: "text-gg-muted" },
  paid: { label: msg("Đã cộng GGCoin"), tone: "text-(--gg-accent-text)" },
  cancelled: { label: msg("Đã hủy"), tone: "text-gg-muted" },
  expired: { label: msg("Hết hạn"), tone: "text-gg-muted" },
  failed: { label: msg("Thất bại"), tone: "text-(--gg-danger-text)" },
};

// Đơn chuyển khoản VietQR (domain/topUpOrder.js): trạng thái viết hoa như máy chủ trả về
export const TOPUP_STATUS = {
  PENDING: ORDER_STATUS.pending,
  PAID: ORDER_STATUS.paid,
  CANCELLED: ORDER_STATUS.cancelled,
  EXPIRED: ORDER_STATUS.expired,
};

export const isFinalStatus = (status) => status !== "pending";

/**
 * Lời báo sau "Kiểm tra trạng thái giao dịch": `check` là kết quả đối soát của máy chủ, `order` là đơn sau khi
 * đối soát. Trả về { text, tone } với tone `success` | `info` | `error`.
 */
export function reconcileNotice(check = {}, order = {}) {
  if (order.status === "paid") {
    return check.credited
      ? { text: msg("Đã tìm thấy giao dịch: GGCoin vừa được cộng vào ví của bạn."), tone: "success" }
      : { text: msg("Đơn này đã được cộng GGCoin."), tone: "success" };
  }
  if (order.status === "failed") {
    return { text: msg("Số tiền giao dịch không khớp với đơn. Hãy gửi phản hồi trong Trung tâm trợ giúp để được hỗ trợ."), tone: "error" };
  }
  if (!check.checked) return { text: msg("Chưa kiểm tra lại được lúc này. Hãy thử lại sau vài giây."), tone: "info" };
  if (check.error) return { text: msg("Chưa liên lạc được cổng thanh toán. Hãy thử lại sau ít phút."), tone: "error" };
  return { text: msg("Cổng thanh toán chưa ghi nhận khoản thanh toán nào cho đơn này."), tone: "info" };
}

/**
 * Trang thanh toán của cổng: cổng mô phỏng trả về một trang của chính web (đi bằng router),
 * cổng thật là trang ngoài (chuyển hẳn cửa sổ). Chỉ chấp nhận http(s).
 */
export function checkoutTarget(url) {
  try {
    const target = new URL(url, window.location.origin);
    if (!/^https?:$/.test(target.protocol)) return null;
    if (target.origin === window.location.origin) return { internal: true, path: target.pathname + target.search };
    return { internal: false, href: target.href };
  } catch {
    return null;
  }
}
