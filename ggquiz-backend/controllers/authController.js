const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const { isMailConfigured, sendVerificationEmail } = require("../services/mailer");
const passwordReset = require("../services/passwordResetService");
const { findUserByEmail } = require("../services/users");
const { isPendingVerification, createPendingUser } = require("../services/authService");
const { sendError, HttpError } = require("../services/httpError");
const { formatUser } = require("../domain/userProfile");
const accountDeletion = require("../services/accountDeletionService");

const prisma = new PrismaClient();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";

const VERIFY_HOURS = 24;
const VERIFY_MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;

const DATABASE_UNAVAILABLE_MESSAGE =
  "Không kết nối được cơ sở dữ liệu. Vui lòng thử lại sau.";
const MAIL_NOT_CONFIGURED = "Máy chủ chưa cấu hình gửi email (SMTP_EMAIL / SMTP_PASSWORD).";
const MAIL_FAILED = "Không gửi được email. Hãy kiểm tra địa chỉ email rồi thử lại sau.";
const BAD_CODE = passwordReset.BAD_CODE;

function isDatabaseUnavailable(error) {
  return (
    error?.name === "PrismaClientInitializationError" ||
    ["P1001", "P1002", "P1017"].includes(error?.code)
  );
}

function handleError(res, error, label) {
  console.error(`${label}:`, error);
  if (isDatabaseUnavailable(error)) {
    return res.status(503).json({ message: DATABASE_UNAVAILABLE_MESSAGE });
  }
  return res.status(500).json({ message: "Lỗi máy chủ. Vui lòng thử lại." });
}

const asText = (value) => (typeof value === "string" ? value : "");

function emailError(email) {
  if (!email) return "Vui lòng nhập email.";
  const [local = ""] = email.split("@");
  const valid =
    email.length <= 254 &&
    local.length <= 64 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email) &&
    !email.includes("..") &&
    !local.startsWith(".") &&
    !local.endsWith(".");
  return valid ? "" : "Email không hợp lệ. Ví dụ đúng: ten@gmail.com";
}

const { passwordError, secondsToWait, hashCode, newCode, codeMatches } = passwordReset;

const expiresIn = (ms) => new Date(Date.now() + ms);

const verifyUrlFor = (token) => `${BACKEND_URL}/api/auth/verify?token=${token}`;

function signAuthToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
      username: user.username,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

exports.register = async (req, res) => {
  try {
    const email = asText(req.body.email).trim().toLowerCase();
    const password = asText(req.body.password);
    const displayName = asText(req.body.displayName);
    const username = asText(req.body.username);

    if (!displayName.trim() || !username.trim() || !email || !password) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin" });
    }
    const invalid = emailError(email) || passwordError(password);
    if (invalid) return res.status(400).json({ message: invalid });
    if (!isMailConfigured()) return res.status(503).json({ message: MAIL_NOT_CONFIGURED });

    const user = await createPendingUser({
      displayName,
      username,
      email,
      password,
      dateOfBirth: asText(req.body.dateOfBirth),
      isDobPublic: req.body.isDobPublic === true,
      verifyExpiresAt: expiresIn(VERIFY_HOURS * 3600 * 1000),
    });

    // Mã OTP 6 số (băm theo id tài khoản nên chỉ ghi được sau khi tạo) đi kèm liên kết trong cùng một thư
    const code = newCode();
    await prisma.authCode.update({
      where: { userId_purpose: { userId: user.id, purpose: "verify" } },
      data: { codeHash: hashCode(user.id, code), attempts: 0 },
    });

    try {
      await sendVerificationEmail(user.email, user.displayName, verifyUrlFor(user.verificationToken), code);
    } catch (mailError) {
      console.error("Send verification email error:", mailError);
      await prisma.user.delete({ where: { id: user.id } });
      return res.status(502).json({ message: MAIL_FAILED });
    }

    return res.status(201).json({
      message: "Đăng ký thành công. Nhập mã xác nhận gồm 6 chữ số đã gửi tới email của bạn để kích hoạt tài khoản.",
      email: user.email,
      requiresVerification: true,
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return handleError(res, error, "Register error");
    return sendError(res, error, "Lỗi máy chủ. Vui lòng thử lại.", "Register error");
  }
};

exports.resendVerification = async (req, res) => {
  try {
    const email = asText(req.body.email).trim();
    const invalid = emailError(email);
    if (invalid) return res.status(400).json({ message: invalid });
    if (!isMailConfigured()) return res.status(503).json({ message: MAIL_NOT_CONFIGURED });

    const done = { message: "Nếu tài khoản đang chờ xác nhận, email mới đã được gửi." };
    const user = await findUserByEmail(prisma, email);
    if (!user || !isPendingVerification(user) || user.status === "banned") return res.json(done);

    const where = { userId_purpose: { userId: user.id, purpose: "verify" } };
    const wait = secondsToWait(await prisma.authCode.findUnique({ where }));
    if (wait > 0) {
      return res.status(429).json({ message: `Vui lòng đợi ${wait} giây rồi gửi lại.`, retryAfter: wait });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const code = newCode();
    const record = {
      codeHash: hashCode(user.id, code),
      attempts: 0,
      expiresAt: expiresIn(VERIFY_HOURS * 3600 * 1000),
      createdAt: new Date(),
    };
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { verificationToken } }),
      prisma.authCode.upsert({
        where,
        update: record,
        create: { userId: user.id, purpose: "verify", ...record },
      }),
    ]);

    try {
      await sendVerificationEmail(user.email, user.displayName, verifyUrlFor(verificationToken), code);
    } catch (mailError) {
      console.error("Resend verification email error:", mailError);
      await prisma.authCode.deleteMany({ where: { userId: user.id, purpose: "verify" } });
      return res.status(502).json({ message: MAIL_FAILED });
    }
    return res.json(done);
  } catch (error) {
    return handleError(res, error, "Resend verification error");
  }
};

/** POST /auth/verify-code: nhập mã OTP trong thư xác nhận; đúng mã thì kích hoạt tài khoản và đăng nhập luôn. */
exports.verifyCode = async (req, res) => {
  try {
    const email = asText(req.body.email).trim();
    const code = asText(req.body.code).trim();
    if (emailError(email)) return res.status(400).json({ message: emailError(email) });
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ message: "Vui lòng nhập mã xác nhận gồm 6 chữ số." });

    const user = await findUserByEmail(prisma, email);
    if (!user || user.status === "banned") return res.status(400).json({ message: BAD_CODE });
    if (!isPendingVerification(user)) {
      return res.status(409).json({ message: "Tài khoản này đã được xác nhận. Bạn có thể đăng nhập ngay.", verified: true });
    }

    const record = await prisma.authCode.findUnique({
      where: { userId_purpose: { userId: user.id, purpose: "verify" } },
    });
    if (!record || !record.codeHash || record.expiresAt < new Date()) {
      return res.status(400).json({ message: "Mã xác nhận đã hết hạn. Hãy gửi lại email xác nhận để nhận mã mới." });
    }
    const counted = await prisma.authCode.updateMany({
      where: { id: record.id, attempts: { lt: VERIFY_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (!counted.count) {
      return res.status(429).json({ message: "Bạn đã nhập sai quá nhiều lần. Hãy gửi lại email xác nhận để nhận mã mới." });
    }
    if (!codeMatches(record, user.id, code)) return res.status(400).json({ message: BAD_CODE });

    // Chỉ một yêu cầu đúng mã được kích hoạt (dòng mã bị xóa đúng một lần)
    const used = await prisma.authCode.deleteMany({ where: { id: record.id } });
    if (!used.count) return res.status(400).json({ message: BAD_CODE });
    const verified = await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, verificationToken: null },
    });

    return res.json({
      message: "Email đã xác nhận! Chào mừng bạn đến GGQuiz.",
      token: signAuthToken(verified),
      user: formatUser(verified),
    });
  } catch (error) {
    return handleError(res, error, "Verify code error");
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const token = String(req.query.token || "").trim();

    if (!token) {
      return res.redirect(`${FRONTEND_URL}/login?verify=missing`);
    }

    const user = await prisma.user.findFirst({
      where: { verificationToken: token },
    });

    if (!user) {
      return res.redirect(`${FRONTEND_URL}/login?verify=invalid`);
    }
    if (user.status === "banned") {
      return res.redirect(`${FRONTEND_URL}/login?verify=banned`);
    }
    // Tài khoản chờ xác nhận từ trước không có dòng AuthCode: vẫn chấp nhận liên kết
    const record = await prisma.authCode.findUnique({
      where: { userId_purpose: { userId: user.id, purpose: "verify" } },
    });
    if (record && record.expiresAt < new Date()) {
      return res.redirect(`${FRONTEND_URL}/login?verify=expired`);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null,
      },
    });
    await prisma.authCode.deleteMany({ where: { userId: user.id, purpose: "verify" } });

    const jwtToken = signAuthToken(user);

    return res.redirect(
      `${FRONTEND_URL}/?auth_token=${encodeURIComponent(jwtToken)}`
    );
  } catch (error) {
    console.error("Verify email error:", error);
    return res.redirect(`${FRONTEND_URL}/login?verify=error`);
  }
};

exports.login = async (req, res) => {
  try {
    const email = asText(req.body.email).trim();
    const password = asText(req.body.password);

    if (!email || !password) {
      return res.status(400).json({ message: "Vui lòng nhập email và mật khẩu" });
    }

    // Không kiểm tra định dạng ở đây để tài khoản cũ vẫn đăng nhập được
    const user = await findUserByEmail(prisma, email);
    const isPasswordValid = user ? await bcrypt.compare(password, user.password) : false;

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Email hoặc mật khẩu không đúng" });
    }

    if (user.status === "banned") {
      return res.status(403).json({ message: "Tài khoản đã bị khóa" });
    }

    // Chỉ chặn tài khoản đang chờ xác nhận; tài khoản cũ không có mã xác nhận vẫn vào được
    if (isPendingVerification(user)) {
      return res.status(403).json({
        message: "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.",
        requiresVerification: true,
        email: user.email,
      });
    }

    // Đăng nhập lại trong 7 ngày sau khi yêu cầu xóa là khôi phục tài khoản
    let restored = false;
    try {
      restored = await accountDeletion.restoreOnLogin(user);
    } catch (error) {
      if (error instanceof HttpError) return sendError(res, error, "", "Login restore");
      throw error;
    }

    return res.status(200).json({
      message: restored ? "Đăng nhập thành công. Tài khoản của bạn đã được khôi phục." : "Đăng nhập thành công",
      token: signAuthToken(user),
      user: formatUser(user),
      restored,
    });
  } catch (error) {
    return handleError(res, error, "Login error");
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const email = asText(req.body.email).trim();
    const invalid = emailError(email);
    if (invalid) return res.status(400).json({ message: invalid });
    return res.json(await passwordReset.requestReset({ email, purpose: "reset" }));
  } catch (error) {
    if (isDatabaseUnavailable(error)) return handleError(res, error, "Forgot password error");
    return sendError(res, error, "Lỗi máy chủ. Vui lòng thử lại.", "Forgot password error");
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const user = await passwordReset.resetWithCode({
      email: asText(req.body.email).trim(),
      code: asText(req.body.code).trim(),
      password: asText(req.body.password),
      purpose: "reset",
    });
    return res.json({ message: "Đã đổi mật khẩu. Bạn có thể đăng nhập ngay.", email: user.email });
  } catch (error) {
    if (isDatabaseUnavailable(error)) return handleError(res, error, "Reset password error");
    return sendError(res, error, "Lỗi máy chủ. Vui lòng thử lại.", "Reset password error");
  }
};
