// Adapter Stripe Checkout. Cần STRIPE_SECRET_KEY và STRIPE_WEBHOOK_SECRET (đơn vị VND, không có số lẻ).
const { hmacHex, sameHex } = require("./signing");

const API = "https://api.stripe.com/v1/checkout/sessions";
const TOLERANCE_S = 300;
const FRONTEND_URL = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");

const stripeProvider = {
  id: "stripe",
  label: "Stripe",
  canSimulate: () => false,
  configured: () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET),

  async createCheckout(order) {
    const form = new URLSearchParams({
      mode: "payment",
      success_url: `${FRONTEND_URL()}/topup/result?order=${order.orderCode}`,
      cancel_url: `${FRONTEND_URL()}/topup/result?order=${order.orderCode}&cancel=1`,
      client_reference_id: order.orderCode,
      "metadata[orderCode]": order.orderCode,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "vnd",
      "line_items[0][price_data][unit_amount]": String(order.amount),
      "line_items[0][price_data][product_data][name]": `${order.coin} GGCoin`,
      expires_at: String(Math.max(Math.floor(new Date(order.expiresAt).getTime() / 1000), Math.floor(Date.now() / 1000) + 1800)),
    });
    const response = await fetch(API, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok || !json.url) throw new Error(`Stripe: ${json.error?.message || response.status}`);
    return { checkoutUrl: json.url, providerRef: json.id };
  },

  /** Hỏi Stripe trạng thái thật của phiên Checkout (providerRef là id phiên). */
  async queryPayment(order) {
    if (!order.providerRef) return { paid: false };
    const response = await fetch(`${API}/${encodeURIComponent(order.providerRef)}`, {
      headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(`Stripe: ${json.error?.message || response.status}`);
    return { paid: json.payment_status === "paid", amount: Number(json.amount_total), reference: String(json.id) };
  },

  parseWebhook(req) {
    const header = String(req.headers["stripe-signature"] || "");
    const parts = Object.fromEntries(header.split(",").map((part) => part.split("=")));
    const raw = req.rawBody?.toString("utf8") || "";
    const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) <= TOLERANCE_S;
    if (!fresh || !sameHex(parts.v1, hmacHex(process.env.STRIPE_WEBHOOK_SECRET || "", `${parts.t}.${raw}`))) {
      throw new Error("Sai chữ ký webhook");
    }
    const event = JSON.parse(raw);
    const session = event.data?.object || {};
    return {
      eventId: String(event.id),
      orderCode: String(session.client_reference_id || session.metadata?.orderCode || ""),
      amount: Number(session.amount_total),
      paid: event.type === "checkout.session.completed" && session.payment_status === "paid",
    };
  },
};

module.exports = stripeProvider;
