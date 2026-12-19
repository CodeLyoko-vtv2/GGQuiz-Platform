// Đăng ký và gửi thư xác nhận (mã 6 số + liên kết).
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { findUserByEmail } = require("./users");
const { createPendingUser } = require("./authService");
const { MailDeliveryError } = require("./mail");
const { MAIL_NOT_CONFIGURED, isMailConfigured, sendVerificationEmail } = require("./mailer");
const { DELIVERY, secondsToWait, issueCode } = require("./emailCodeService");
const { isPendingVerification } = require("../domain/accountState");

const VERIFY_HOURS = 24;
const VERIFY_TTL_MS = VERIFY_HOURS * 3600 * 1000;
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";

const REGISTER_MAIL_FAILED =
  "Không gửi được thư xác nhận nên tài khoản chưa được tạo. Hãy kiểm tra địa chỉ email rồi đăng ký lại.";
const RESEND_MAIL_FAILED =
  "Không gửi được thư xác nhận. Mã và liên kết trong thư trước (nếu còn hạn) vẫn dùng được. Hãy thử lại sau ít phút.";

const verifyUrlFor = (token) => `${BACKEND_URL}/api/auth/verify?token=${token}`;

function requireMail() {
  if (!isMailConfigured()) throw new HttpError(503, MAIL_NOT_CONFIGURED);
}

/**
 * Gửi mã mới kèm liên kết. Liên kết giữ nguyên token của tài khoản, nên liên kết trong các thư trước
 * không bị hỏng dù lần gửi này thành hay bại.
 */
const sendVerification = (user) =>
  issueCode(prisma, {
    userId: user.id,
    purpose: "verify",
    ttlMs: VERIFY_TTL_MS,
    send: (code) => sendVerificationEmail(user.email, user.displayName, verifyUrlFor(user.verificationToken), code),
  });

/** Xóa tài khoản vừa tạo mà thư chắc chắn không tới, để người dùng đăng ký lại được ngay. */
async function discardUnreachableAccount(userId) {
  try {
    await prisma.user.delete({ where: { id: userId } });
  } catch (error) {
    // Còn lại tài khoản chờ xác nhận: đăng ký lại sẽ được dẫn tới trang gửi lại thư
    console.error(`Discard unreachable account ${userId}:`, error);
  }
}

/**
 * Tạo tài khoản chờ xác nhận và gửi thư. `mailUnconfirmed`: quá thời hạn nên chưa rõ thư đã đi chưa,
 * tài khoản được giữ để người dùng nhập mã hoặc bấm gửi lại.
 */
async function register(input) {
  requireMail();
  const user = await createPendingUser({ ...input, verifyExpiresAt: new Date(Date.now() + VERIFY_TTL_MS) });
  try {
    const delivery = await sendVerification(user);
    return { email: user.email, mailUnconfirmed: delivery === DELIVERY.UNKNOWN };
  } catch (error) {
    await discardUnreachableAccount(user.id);
    if (error instanceof MailDeliveryError) throw new HttpError(502, REGISTER_MAIL_FAILED);
    throw error;
  }
}

/** Gửi lại thư. Email lạ hoặc đã xác nhận cũng trả kết quả như đã gửi, để không lộ tài khoản. */
async function resend(email) {
  requireMail();
  const user = await findUserByEmail(prisma, email);
  if (!user || !isPendingVerification(user) || user.status === "banned") return { mailUnconfirmed: false };

  const where = { userId_purpose: { userId: user.id, purpose: "verify" } };
  const wait = secondsToWait(await prisma.authCode.findUnique({ where }));
  if (wait > 0) throw new HttpError(429, `Vui lòng đợi ${wait} giây rồi gửi lại.`, { retryAfter: wait });

  try {
    const delivery = await sendVerification(user);
    return { mailUnconfirmed: delivery === DELIVERY.UNKNOWN };
  } catch (error) {
    if (error instanceof MailDeliveryError) throw new HttpError(502, RESEND_MAIL_FAILED);
    throw error;
  }
}

module.exports = { register, resend };
