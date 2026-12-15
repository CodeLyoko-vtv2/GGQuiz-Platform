// Adapter PayOS (chuyển khoản VietQR qua tài khoản trung gian, không lộ tài khoản cá nhân).
// Cần PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY. Tài liệu: https://payos.vn/docs
const { hmacHex, sameHex } = require("./signing");

const API = "https://api-merchant.payos.vn/v2/payment-requests";
const FRONTEND_URL = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
const checksumKey = () => process.env.PAYOS_CHECKSUM_KEY || "";

/** Chuỗi ký của PayOS: các khóa xếp A→Z, nối "khóa=giá trị" bằng "&". */
function signData(data) {
  const text = Object.keys(data)
    .sort()
    .map((key) => {
      const value = data[key];
      const shown = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : value;
      return `${key}=${shown}`;
    })
    .join("&");
  return hmacHex(checksumKey(), text);
}

const payosProvider = {
  id: "payos",
  label: "PayOS",
  canSimulate: () => false,
  configured: () => Boolean(process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && checksumKey()),

  async createCheckout(order) {
    const fields = {
      amount: order.amount,
      cancelUrl: `${FRONTEND_URL()}/topup/result?order=${order.orderCode}&cancel=1`,
      description: `GGQUIZ ${order.orderCode}`.slice(0, 25),
      orderCode: Number(order.orderCode),
      returnUrl: `${FRONTEND_URL()}/topup/result?order=${order.orderCode}`,
    };
    const response = await fetch(API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": process.env.PAYOS_CLIENT_ID,
        "x-api-key": process.env.PAYOS_API_KEY,
      },
      body: JSON.stringify({
        ...fields,
        expiredAt: Math.floor(new Date(order.expiresAt).getTime() / 1000),
        signature: signData(fields),
      }),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || json.code !== "00") throw new Error(`PayOS: ${json.desc || response.status}`);
    return { checkoutUrl: json.data.checkoutUrl, providerRef: json.data.paymentLinkId };
  },

  /** Hỏi PayOS trạng thái thật của đơn (GET /v2/payment-requests/{orderCode}). */
  async queryPayment(order) {
    const response = await fetch(`${API}/${order.orderCode}`, {
      headers: { "x-client-id": process.env.PAYOS_CLIENT_ID, "x-api-key": process.env.PAYOS_API_KEY },
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || json.code !== "00") throw new Error(`PayOS: ${json.desc || response.status}`);
    const data = json.data || {};
    return {
      paid: data.status === "PAID",
      amount: Number(data.amountPaid ?? data.amount),
      reference: String(data.id || order.orderCode),
    };
  },

  parseWebhook(req) {
    const body = req.body || {};
    if (!body.data || !sameHex(body.signature, signData(body.data))) throw new Error("Sai chữ ký webhook");
    const data = body.data;
    return {
      eventId: String(data.reference || data.paymentLinkId || data.orderCode),
      orderCode: String(data.orderCode),
      amount: Number(data.amount),
      paid: body.success === true && data.code === "00",
    };
  },
};

module.exports = Object.assign(payosProvider, { signData });
