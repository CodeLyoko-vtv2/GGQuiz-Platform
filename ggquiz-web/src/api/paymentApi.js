// Nạp GGCoin qua cổng thanh toán (/api/payments). Web không bao giờ thấy số tài khoản: chỉ có đường dẫn
// tới trang thanh toán của cổng.
import api from "./client";

const read = (request) => request.then(({ data }) => data);

export const getTopUpPacks = () => read(api.get("/payments/packs"));
export const createPaymentOrder = (packId) => read(api.post("/payments/orders", { packId }));
export const getPaymentOrder = (code) => read(api.get(`/payments/orders/${code}`));
export const cancelPaymentOrder = (code) => read(api.post(`/payments/orders/${code}/cancel`));
/** Chỉ ở môi trường phát triển (cổng mô phỏng): giả lập cổng báo "đã thanh toán". */
export const simulatePayment = (code) => read(api.post(`/payments/orders/${code}/simulate`));
export const getMyPaymentOrders = () => read(api.get("/payments/orders"));
