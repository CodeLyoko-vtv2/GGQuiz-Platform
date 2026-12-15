// Trạng thái đơn nạp GGCoin (backend services/paymentService.js) và cách đi tới trang thanh toán.
import { msg } from "../i18n";

export const ORDER_STATUS = {
  pending: { label: msg("Chờ thanh toán"), tone: "text-gg-muted" },
  paid: { label: msg("Đã cộng GGCoin"), tone: "text-(--gg-accent-text)" },
  cancelled: { label: msg("Đã hủy"), tone: "text-gg-muted" },
  expired: { label: msg("Hết hạn"), tone: "text-gg-muted" },
  failed: { label: msg("Thất bại"), tone: "text-(--gg-danger-text)" },
};

export const isFinalStatus = (status) => status !== "pending";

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
