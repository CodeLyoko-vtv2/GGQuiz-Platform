// Chọn cổng thanh toán (Adapter / Strategy): mọi cổng có cùng giao diện
// { id, label, canSimulate(), createCheckout(order), queryPayment(order), parseWebhook(req) }. Đổi cổng chỉ cần đặt
// PAYMENT_PROVIDER = mock | payos | stripe trong .env. Thiếu cấu hình thì không bao giờ rơi về luồng lộ
// tài khoản cá nhân: ở production báo lỗi, ở máy phát triển dùng cổng mô phỏng.
const mock = require("./mockProvider");
const payos = require("./payosProvider");
const stripe = require("./stripeProvider");

const PROVIDERS = { mock, payos, stripe };

function activeProvider() {
  const wanted = String(process.env.PAYMENT_PROVIDER || "").toLowerCase();
  const provider = PROVIDERS[wanted];
  if (provider && (!provider.configured || provider.configured())) return provider;
  return process.env.NODE_ENV === "production" ? null : mock;
}

const providerById = (id) => PROVIDERS[id] || null;

module.exports = { activeProvider, providerById };
