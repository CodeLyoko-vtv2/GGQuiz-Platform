const express = require("express");
const {
  register,
  login,
  verifyEmail,
  verifyCode,
  resendVerification,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

const { authLimiters } = require("../middleware/rateLimit");

const router = express.Router();
// failures: chỉ lượt thất bại tính vào hạn mức; mail: mọi lượt (mỗi lượt gửi một thư)
const limit = authLimiters();

router.post("/register", limit.mail, register);
router.post("/login", limit.failures, login);
router.get("/verify", verifyEmail);
router.post("/verify-code", limit.failures, verifyCode);
router.post("/resend-verification", limit.mail, resendVerification);
router.post("/forgot-password", limit.mail, forgotPassword);
router.post("/reset-password", limit.failures, resetPassword);

module.exports = router;
