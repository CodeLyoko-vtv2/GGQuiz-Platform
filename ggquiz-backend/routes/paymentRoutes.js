const express = require("express");
const payments = require("../controllers/paymentController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Cổng thanh toán gọi vào, không có phiên đăng nhập: chữ ký trong yêu cầu là thứ xác thực
router.post("/webhook/:provider", payments.webhook);

router.get("/packs", authMiddleware, payments.packs);
router.get("/orders", authMiddleware, payments.mine);
router.post("/orders", authMiddleware, payments.createOrder);
router.get("/orders/:code", authMiddleware, payments.getOrder);
router.post("/orders/:code/reconcile", authMiddleware, payments.reconcile);
router.post("/orders/:code/cancel", authMiddleware, payments.cancel);
router.post("/orders/:code/simulate", authMiddleware, payments.simulate);

module.exports = router;
