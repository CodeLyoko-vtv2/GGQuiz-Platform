// Nạp GGCoin qua cổng thanh toán (services/paymentService.js)
const payments = require("../services/paymentService");
const sepayTopUp = require("../services/sepayTopUpService");
const { sendError } = require("../services/httpError");

const handle = (label, action) => async (req, res) => {
  try {
    return res.json(await action(req));
  } catch (error) {
    return sendError(res, error, "Không thực hiện được thao tác thanh toán", label);
  }
};

// `sepay`: web dùng luồng chuyển khoản VietQR khi máy chủ đã cấu hình (không kèm số tài khoản ở đây)
exports.packs = handle("Payment packs error", async (req) => ({ ...(await payments.packs(req.user.id)), sepay: sepayTopUp.publicInfo() }));
exports.mine = handle("Payment orders error", (req) => payments.mine(req.user.id));
exports.createOrder = handle("Create payment order error", (req) => payments.createOrder(req.user.id, req.body));
exports.getOrder = handle("Get payment order error", (req) => payments.getOrder(req.user.id, req.params.code));
exports.reconcile = handle("Reconcile payment order error", (req) => payments.reconcile(req.user.id, req.params.code));
exports.cancel = handle("Cancel payment order error", (req) => payments.cancel(req.user.id, req.params.code));
exports.simulate = handle("Simulate payment error", (req) => payments.simulate(req.user.id, req.params.code, req.body));
exports.webhook = handle("Payment webhook error", (req) => payments.handleWebhook(req.params.provider, req));
