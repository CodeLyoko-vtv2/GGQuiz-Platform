// Cổng thanh toán mô phỏng cho môi trường phát triển: trang thanh toán là /checkout/:orderCode của web,
// webhook được ký HMAC như cổng thật để đi đúng đường kiểm tra chữ ký và chống cộng trùng.
const crypto = require("crypto");
const { hmacHex, sameHex } = require("./signing");

const SECRET = () => process.env.MOCK_PAYMENT_SECRET || "ggquiz-mock-payment-secret";
const FRONTEND_URL = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
const HEADER = "x-mock-signature";

// Sổ của cổng mô phỏng: đơn đã được trả ở cổng nhưng webhook bị "thất lạc" (nút mô phỏng mất webhook).
// Chỉ nằm trong bộ nhớ, đủ để thử đối soát ở môi trường phát triển.
const gatewayLedger = new Map();

const mockProvider = {
  id: "mock",
  label: "GGPay Sandbox",
  sandbox: true,
  // Được bấm "Mô phỏng thanh toán thành công" (không bao giờ ở môi trường production)
  canSimulate: () => process.env.NODE_ENV !== "production" || process.env.PAYMENT_ALLOW_SIMULATE === "true",

  async createCheckout(order) {
    return { checkoutUrl: `${FRONTEND_URL()}/checkout/${order.orderCode}`, providerRef: `mock_${order.orderCode}` };
  },

  /** Dựng một webhook "đã thanh toán" đã ký, giống thứ cổng thật sẽ gửi. */
  simulatedWebhook(order) {
    const body = JSON.stringify({
      eventId: `evt_${crypto.randomUUID()}`,
      orderCode: order.orderCode,
      amount: order.amount,
      status: "paid",
    });
    return { rawBody: Buffer.from(body), headers: { [HEADER]: hmacHex(SECRET(), body) } };
  },

  /** Giả lập cổng đã nhận tiền nhưng không gửi webhook: chỉ đối soát mới phát hiện được. */
  markPaidWithoutWebhook(order) {
    gatewayLedger.set(order.orderCode, { amount: order.amount, reference: `mockpay_${crypto.randomUUID()}` });
  },

  /** Hỏi cổng trạng thái thật của đơn: { paid, amount, reference }. */
  async queryPayment(order) {
    const paid = gatewayLedger.get(order.orderCode);
    return paid ? { paid: true, amount: paid.amount, reference: paid.reference } : { paid: false };
  },

  /** { eventId, orderCode, amount, paid } hoặc ném lỗi khi chữ ký sai. */
  parseWebhook(req) {
    const raw = req.rawBody?.toString("utf8") || "";
    if (!sameHex(req.headers[HEADER], hmacHex(SECRET(), raw))) throw new Error("Sai chữ ký webhook");
    const data = JSON.parse(raw);
    return { eventId: String(data.eventId), orderCode: String(data.orderCode), amount: Number(data.amount), paid: data.status === "paid" };
  },
};

module.exports = mockProvider;
