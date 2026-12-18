// Ký và so chữ ký HMAC-SHA256, dùng chung cho các cổng thanh toán.
const crypto = require("crypto");

const hmacHex = (secret, text) => crypto.createHmac("sha256", secret).update(text).digest("hex");

/** So hai chuỗi hex không lộ thời gian so (timing-safe). */
function sameHex(a, b) {
  const left = Buffer.from(String(a || ""), "hex");
  const right = Buffer.from(String(b || ""), "hex");
  return left.length > 0 && left.length === right.length && crypto.timingSafeEqual(left, right);
}

module.exports = { hmacHex, sameHex };
