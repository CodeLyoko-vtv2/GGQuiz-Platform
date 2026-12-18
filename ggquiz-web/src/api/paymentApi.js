// Nạp GGCoin qua cổng thanh toán (/api/payments). Web không bao giờ thấy số tài khoản: chỉ có đường dẫn
// tới trang thanh toán của cổng.
import api from "./client";

const read = (request) => request.then(({ data }) => data);

export const getTopUpPacks = () => read(api.get("/payments/packs"));
export const createPaymentOrder = (packId) => read(api.post("/payments/orders", { packId }));
export const getPaymentOrder = (code) => read(api.get(`/payments/orders/${code}`));
export const cancelPaymentOrder = (code) => read(api.post(`/payments/orders/${code}/cancel`));
/** Hỏi thẳng cổng thanh toán về đơn này ("Kiểm tra trạng thái giao dịch"), phòng khi webhook trễ hay thất lạc. */
export const reconcilePaymentOrder = (code) => read(api.post(`/payments/orders/${code}/reconcile`));
/**
 * Chỉ ở môi trường phát triển (cổng mô phỏng): giả lập cổng báo "đã thanh toán". `webhook: false` giả lập
 * tiền đã về cổng nhưng webhook thất lạc, để thử nút kiểm tra trạng thái.
 */
export const simulatePayment = (code, { webhook = true } = {}) =>
  read(api.post(`/payments/orders/${code}/simulate`, { webhook }));
export const getMyPaymentOrders = () => read(api.get("/payments/orders"));

// Nạp bằng chuyển khoản VietQR (SePay). Gói chỉ gửi bằng mã: giá và số GGCoin do máy chủ quyết định.
export const createTopUpOrder = (packageCode) => read(api.post("/payments/topup", { packageCode }));
export const getTopUpOrder = (orderCode) => read(api.get(`/payments/topup/${encodeURIComponent(orderCode)}`));
export const getMyTopUpOrders = () => read(api.get("/payments/topup"));
