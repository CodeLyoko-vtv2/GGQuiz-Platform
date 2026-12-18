const express = require("express");
const payments = require("../controllers/paymentController");
const sepayTopUp = require("../controllers/sepayTopUpController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Cổng thanh toán gọi vào, không có phiên đăng nhập: chữ ký trong yêu cầu là thứ xác thực
router.post("/webhook/:provider", payments.webhook);

// SePay báo giao dịch chuyển khoản về: chữ ký HMAC trong header là thứ xác thực, nên không có JWT và không giới hạn tần suất.
// Thân thô (req.rawBody) do middleware/jsonBody.js giữ lại.
router.post("/sepay/webhook", sepayTopUp.webhook);

// Nạp bằng chuyển khoản VietQR (static trước :orderCode)
router.post("/topup", authMiddleware, sepayTopUp.create);
router.get("/topup", authMiddleware, sepayTopUp.mine);
router.get("/topup/:orderCode", authMiddleware, sepayTopUp.get);

router.get("/packs", authMiddleware, payments.packs);
router.get("/orders", authMiddleware, payments.mine);
router.post("/orders", authMiddleware, payments.createOrder);
router.get("/orders/:code", authMiddleware, payments.getOrder);
router.post("/orders/:code/reconcile", authMiddleware, payments.reconcile);
router.post("/orders/:code/cancel", authMiddleware, payments.cancel);
router.post("/orders/:code/simulate", authMiddleware, payments.simulate);

module.exports = router;
