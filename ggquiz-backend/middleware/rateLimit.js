// Giới hạn tần suất cho các endpoint nhạy cảm. Hai chính sách:
//  - "failures": chỉ đếm lượt thất bại (mã >= 400), lượt thành công không tốn; dùng cho đăng nhập, nhập mã.
//  - "requests": đếm mọi lượt; dùng cho endpoint gửi thư (quên mật khẩu, gửi lại mã xác nhận).
// Khóa theo địa chỉ IP (đặt TRUST_PROXY khi chạy sau proxy, xem server.js) và theo tên chính sách.
const { createLimiter, readRateLimitConfig, waitText } = require("../domain/rateLimit");

function rateLimit({ name, policy = "failures", max, config = readRateLimitConfig() }) {
  if (!config.enabled) return (_req, _res, next) => next();
  const limiter = createLimiter({ windowMs: config.windowMs, max });
  setInterval(() => limiter.prune(), config.windowMs).unref();

  return (req, res, next) => {
    const key = `${name}:${req.ip}`;
    const { allowed, retryAfterMs } = limiter.check(key);
    if (!allowed) {
      res.set("Retry-After", String(Math.ceil(retryAfterMs / 1000)));
      return res.status(429).json({
        message: `Bạn thử quá nhiều lần. Hãy đợi khoảng ${waitText(retryAfterMs)} rồi thử lại.`,
        code: "RATE_LIMITED",
        retryAfterMs,
      });
    }
    if (policy === "requests") limiter.hit(key);
    else res.on("finish", () => res.statusCode >= 400 && limiter.hit(key));
    return next();
  };
}

/** Bộ giới hạn dùng chung cho các route đăng nhập / nhập mã / gửi thư. */
function authLimiters(config = readRateLimitConfig()) {
  return {
    failures: rateLimit({ name: "auth-failures", policy: "failures", max: config.failedAttempts, config }),
    mail: rateLimit({ name: "auth-mail", policy: "requests", max: config.mailRequests, config }),
  };
}

module.exports = { rateLimit, authLimiters };
