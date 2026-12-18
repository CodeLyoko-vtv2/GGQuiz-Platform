// Đặt lại mật khẩu bằng mã 6 chữ số gửi qua email, dùng chung cho người học (/api/auth) và Quản trị viên (/api/admin).
// Mã được lưu dạng HMAC trong AuthCode; mỗi mục đích (`purpose`) có một dòng riêng cho mỗi tài khoản.
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { findUserByEmail } = require("./users");
const { isMailConfigured, sendResetCode } = require("./mailer");

const RESET_MINUTES = 10;
const RESET_MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;

const MAIL_NOT_CONFIGURED = "Máy chủ chưa cấu hình gửi email (SMTP_EMAIL / SMTP_PASSWORD).";
const MAIL_FAILED = "Không gửi được email. Hãy kiểm tra địa chỉ email rồi thử lại sau.";
const BAD_CODE = "Mã xác nhận không đúng hoặc đã quá thời hạn.";

const hashCode = (userId, code) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${userId}:${code}`).digest("hex");

const newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");

const secondsToWait = (record) =>
  record ? Math.ceil(RESEND_SECONDS - (Date.now() - record.createdAt.getTime()) / 1000) : 0;

function passwordError(password) {
  if (password.length < 6) return "Mật khẩu phải có ít nhất 6 ký tự.";
  // bcrypt chỉ dùng 72 byte đầu
  if (Buffer.byteLength(password, "utf8") > 72) return "Mật khẩu quá dài (tối đa 72 ký tự).";
  return "";
}

/** So mã với bản băm trong thời gian không đổi. */
function codeMatches(record, userId, code) {
  const expected = Buffer.from(record.codeHash || "", "hex");
  const actual = Buffer.from(hashCode(userId, code), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

/**
 * Gửi mã đặt lại. Luôn trả cùng một câu dù email có tài khoản hay không.
 * `eligible(user)`: tài khoản có được đặt lại theo đường này không (Quản trị viên chỉ nhận ADMIN).
 * `consoleFallback`: chưa cấu hình SMTP thì in mã ra console máy chủ thay vì báo lỗi (chỉ dùng cho quản trị).
 */
async function requestReset({ email, purpose = "reset", eligible = () => true, consoleFallback = false }) {
  const mailReady = isMailConfigured();
  if (!mailReady && !consoleFallback) throw new HttpError(503, MAIL_NOT_CONFIGURED);

  const done = {
    message: "Nếu email này có tài khoản phù hợp, mã xác nhận đã được gửi. Hãy kiểm tra cả mục Spam.",
    retryAfter: RESEND_SECONDS,
  };
  const user = await findUserByEmail(prisma, email);
  if (!user || user.status === "banned" || !eligible(user)) return done;

  const where = { userId_purpose: { userId: user.id, purpose } };
  if (secondsToWait(await prisma.authCode.findUnique({ where })) > 0) return done;

  const code = newCode();
  const record = {
    codeHash: hashCode(user.id, code),
    attempts: 0,
    expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
    createdAt: new Date(),
  };
  await prisma.authCode.upsert({ where, update: record, create: { userId: user.id, purpose, ...record } });

  if (!mailReady) {
    console.warn(`[GGQuiz] SMTP chưa cấu hình. Mã đặt lại mật khẩu (${purpose}) cho ${user.email}: ${code} (hết hạn sau ${RESET_MINUTES} phút)`);
    return done;
  }
  try {
    await sendResetCode(user.email, user.displayName, code, RESET_MINUTES);
  } catch (mailError) {
    console.error("Send reset code error:", mailError);
    await prisma.authCode.deleteMany({ where: { userId: user.id, purpose } });
    throw new HttpError(502, MAIL_FAILED);
  }
  return done;
}

/** Kiểm tra mã rồi đặt mật khẩu mới. Trả về tài khoản đã đổi. */
async function resetWithCode({ email, code, password, purpose = "reset", eligible = () => true }) {
  if (!email || !/^\d{6}$/.test(code)) throw new HttpError(400, "Vui lòng nhập mã xác nhận gồm 6 chữ số.");
  const invalid = passwordError(password);
  if (invalid) throw new HttpError(400, invalid);

  const user = await findUserByEmail(prisma, email);
  if (!user || user.status === "banned" || !eligible(user)) throw new HttpError(400, BAD_CODE);

  const record = await prisma.authCode.findUnique({ where: { userId_purpose: { userId: user.id, purpose } } });
  if (!record || record.expiresAt < new Date()) throw new HttpError(400, BAD_CODE);

  // Tăng số lần thử trước khi so mã để nhiều yêu cầu song song không vượt được giới hạn
  const counted = await prisma.authCode.updateMany({
    where: { id: record.id, attempts: { lt: RESET_MAX_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (!counted.count) throw new HttpError(429, "Bạn đã nhập sai quá nhiều lần. Hãy gửi lại mã mới.");
  if (!codeMatches(record, user.id, code)) throw new HttpError(400, BAD_CODE);

  const hashed = await bcrypt.hash(password, 10);
  // Mã chỉ dùng được một lần
  const used = await prisma.authCode.deleteMany({ where: { id: record.id } });
  if (!used.count) throw new HttpError(400, BAD_CODE);
  await prisma.user.update({
    where: { id: user.id },
    // Nhận được mã nghĩa là email đúng là của họ
    data: { password: hashed, isVerified: true, verificationToken: null },
  });
  await prisma.authCode.deleteMany({ where: { userId: user.id } });
  return user;
}

module.exports = {
  RESET_MINUTES,
  RESEND_SECONDS,
  MAIL_NOT_CONFIGURED,
  MAIL_FAILED,
  BAD_CODE,
  hashCode,
  newCode,
  codeMatches,
  secondsToWait,
  passwordError,
  requestReset,
  resetWithCode,
};
