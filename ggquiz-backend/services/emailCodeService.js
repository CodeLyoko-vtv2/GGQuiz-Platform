// Mã 6 chữ số gửi qua email, lưu dạng HMAC trong AuthCode: mỗi mục đích (`purpose`) một dòng cho mỗi tài khoản.
const crypto = require("crypto");
const { MailDeliveryError } = require("./mail");
const { MAIL_OUTCOME } = require("../domain/mailDelivery");

const RESEND_SECONDS = 60;
const DELIVERY = { SENT: "sent", UNKNOWN: "unknown" };

const hashCode = (userId, code) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${userId}:${code}`).digest("hex");

const newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");

const secondsToWait = (record, now = Date.now()) =>
  record ? Math.ceil(RESEND_SECONDS - (now - record.createdAt.getTime()) / 1000) : 0;

/** So mã với bản băm trong thời gian không đổi. */
function codeMatches(record, userId, code) {
  const expected = Buffer.from(record.codeHash || "", "hex");
  const actual = Buffer.from(hashCode(userId, code), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

/**
 * Lưu mã mới rồi gửi bằng `send(code)`. Thư chắc chắn chưa đi thì trả lại mã cũ (mã trong thư trước vẫn
 * dùng được) và ném MailDeliveryError. Trả về DELIVERY.UNKNOWN khi không rõ thư đã đi chưa: giữ mã mới.
 */
async function issueCode(prisma, { userId, purpose, ttlMs, send }) {
  const where = { userId_purpose: { userId, purpose } };
  const previous = await prisma.authCode.findUnique({ where });
  const code = newCode();
  const record = {
    codeHash: hashCode(userId, code),
    attempts: 0,
    expiresAt: new Date(Date.now() + ttlMs),
    createdAt: new Date(),
  };
  await prisma.authCode.upsert({ where, update: record, create: { userId, purpose, ...record } });

  try {
    await send(code);
    return DELIVERY.SENT;
  } catch (error) {
    if (error instanceof MailDeliveryError && error.outcome === MAIL_OUTCOME.UNKNOWN) return DELIVERY.UNKNOWN;
    await restoreCode(prisma, { userId, purpose, replacedHash: record.codeHash, previous });
    throw error;
  }
}

/** Chỉ đụng tới dòng còn mang mã vừa ghi, để không ghi đè mã của một yêu cầu gửi lại chạy sau. */
async function restoreCode(prisma, { userId, purpose, replacedHash, previous }) {
  const where = { userId, purpose, codeHash: replacedHash };
  if (!previous) return prisma.authCode.deleteMany({ where });
  const { codeHash, attempts, expiresAt, createdAt } = previous;
  return prisma.authCode.updateMany({ where, data: { codeHash, attempts, expiresAt, createdAt } });
}

module.exports = { RESEND_SECONDS, DELIVERY, hashCode, newCode, secondsToWait, codeMatches, issueCode };
