// Nạp GGCoin bằng chuyển khoản VietQR + SePay (services/sepayTopUpService.js)
const sepayTopUp = require("../services/sepayTopUpService");
const { sendError } = require("../services/httpError");

const handle = (label, action) => async (req, res) => {
  try {
    return res.json(await action(req));
  } catch (error) {
    return sendError(res, error, "Không thực hiện được thao tác nạp tiền", label);
  }
};

exports.create = handle("Create top-up order error", (req) => sepayTopUp.createOrder(req.user.id, req.body));
exports.mine = handle("List top-up orders error", (req) => sepayTopUp.listMine(req.user.id));
exports.get = handle("Get top-up order error", (req) => sepayTopUp.getOrder(req.user, req.params.orderCode));

/** SePay chỉ cần mã HTTP và JSON { success: true }; lỗi hệ thống trả 500 để SePay gửi lại. */
exports.webhook = async (req, res) => {
  try {
    const result = await sepayTopUp.receiveWebhook({ headers: req.headers, rawBody: req.rawBody });
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("[SePay] Webhook error:", error);
    return res.status(500).json({ success: false, message: "Lỗi hệ thống" });
  }
};
