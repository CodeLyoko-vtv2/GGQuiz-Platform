const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const { isMailConfigured, sendVerificationEmail, sendResetCode } = require("../services/mailer");
const { findUserByEmail } = require("../services/users");

const prisma = new PrismaClient();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";
const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";

const VERIFY_HOURS = 24;
const RESET_MINUTES = 10;
const RESET_MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;

const DATABASE_UNAVAILABLE_MESSAGE =
  "Không kết nối được cơ sở dữ liệu. Vui lòng thử lại sau.";
const MAIL_NOT_CONFIGURED = "Máy chủ chưa cấu hình gửi email (SMTP_EMAIL / SMTP_PASSWORD).";
const MAIL_FAILED = "Không gửi được email. Hãy kiểm tra địa chỉ email rồi thử lại sau.";
const BAD_CODE = "Mã xác nhận không đúng hoặc đã quá thời hạn.";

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

function passwordError(password) {
  if (password.length < 6) return "Mật khẩu phải có ít nhất 6 ký tự.";
  // bcrypt chỉ dùng 72 byte đầu
  if (Buffer.byteLength(password, "utf8") > 72) return "Mật khẩu quá dài (tối đa 72 ký tự).";
  return "";
}

const isPendingVerification = (user) => !user.isVerified && Boolean(user.verificationToken);

const expiresIn = (ms) => new Date(Date.now() + ms);

function hashCode(userId, code) {
  return crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${userId}:${code}`).digest("hex");
}

const secondsToWait = (record) =>
  record ? Math.ceil(RESEND_SECONDS - (Date.now() - record.createdAt.getTime()) / 1000) : 0;

const verifyUrlFor = (token) => `${BACKEND_URL}/api/auth/verify?token=${token}`;

function signAuthToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar || "",
  theme: user.theme || "light",
  language: user.language || "vi",
  plan: user.plan || "free",
});

exports.register = async (req, res) => {
  try {
    const name = asText(req.body.name).replace(/\s+/g, " ").trim();
    const email = asText(req.body.email).trim().toLowerCase();
    const password = asText(req.body.password);

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin" });
    }
    if (name.length < 2 || name.length > 50) {
      return res.status(400).json({ message: "Tên người dùng phải từ 2 đến 50 ký tự." });
    }
    const invalid = emailError(email) || passwordError(password);
    if (invalid) return res.status(400).json({ message: invalid });
    if (!isMailConfigured()) return res.status(503).json({ message: MAIL_NOT_CONFIGURED });

    const existing = await findUserByEmail(prisma, email);
    if (existing) {
      const pending = isPendingVerification(existing);
      return res.status(409).json({
        message: pending
          ? "Email này đã đăng ký nhưng chưa xác nhận. Hãy mở hộp thư hoặc gửi lại email xác nhận."
          : "Email đã được sử dụng",
        requiresVerification: pending,
        email: existing.email,
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: await bcrypt.hash(password, 10),
        isVerified: false,
        verificationToken,
        authCodes: {
          create: { purpose: "verify", expiresAt: expiresIn(VERIFY_HOURS * 3600 * 1000) },
        },
      },
    });

    try {
      await sendVerificationEmail(user.email, user.name, verifyUrlFor(verificationToken));
    } catch (mailError) {
      console.error("Send verification email error:", mailError);
      await prisma.user.delete({ where: { id: user.id } });
      return res.status(502).json({ message: MAIL_FAILED });
    }

    return res.status(201).json({
      message: "Đăng ký thành công. Vui lòng kiểm tra email để xác nhận tài khoản.",
      email: user.email,
      requiresVerification: true,
    });
  } catch (error) {
    if (error?.code === "P2002") {
      return res.status(409).json({ message: "Email đã được sử dụng" });
    }
    return handleError(res, error, "Register error");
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
    const record = { expiresAt: expiresIn(VERIFY_HOURS * 3600 * 1000), createdAt: new Date() };
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { verificationToken } }),
      prisma.authCode.upsert({
        where,
        update: record,
        create: { userId: user.id, purpose: "verify", ...record },
      }),
    ]);

    try {
      await sendVerificationEmail(user.email, user.name, verifyUrlFor(verificationToken));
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

    return res.status(200).json({
      message: "Đăng nhập thành công",
      token: signAuthToken(user),
      user: publicUser(user),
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
    if (!isMailConfigured()) return res.status(503).json({ message: MAIL_NOT_CONFIGURED });

    // Cùng một câu trả lời dù email có tài khoản hay không
    const done = {
      message: "Nếu email này có tài khoản GGQuiz, mã xác nhận đã được gửi. Hãy kiểm tra cả mục Spam.",
      retryAfter: RESEND_SECONDS,
    };
    const user = await findUserByEmail(prisma, email);
    if (!user || user.status === "banned") return res.json(done);

    const where = { userId_purpose: { userId: user.id, purpose: "reset" } };
    if (secondsToWait(await prisma.authCode.findUnique({ where })) > 0) return res.json(done);

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    const record = {
      codeHash: hashCode(user.id, code),
      attempts: 0,
      expiresAt: expiresIn(RESET_MINUTES * 60 * 1000),
      createdAt: new Date(),
    };
    await prisma.authCode.upsert({
      where,
      update: record,
      create: { userId: user.id, purpose: "reset", ...record },
    });

    try {
      await sendResetCode(user.email, user.name, code, RESET_MINUTES);
    } catch (mailError) {
      console.error("Send reset code error:", mailError);
      await prisma.authCode.deleteMany({ where: { userId: user.id, purpose: "reset" } });
      return res.status(502).json({ message: MAIL_FAILED });
    }
    return res.json(done);
  } catch (error) {
    return handleError(res, error, "Forgot password error");
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const email = asText(req.body.email).trim();
    const code = asText(req.body.code).trim();
    const password = asText(req.body.password);

    if (!email || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ message: "Vui lòng nhập mã xác nhận gồm 6 chữ số." });
    }
    const invalid = passwordError(password);
    if (invalid) return res.status(400).json({ message: invalid });

    const user = await findUserByEmail(prisma, email);
    if (!user || user.status === "banned") return res.status(400).json({ message: BAD_CODE });

    const record = await prisma.authCode.findUnique({
      where: { userId_purpose: { userId: user.id, purpose: "reset" } },
    });
    if (!record || record.expiresAt < new Date()) return res.status(400).json({ message: BAD_CODE });

    // Tăng số lần thử trước khi so mã để nhiều yêu cầu song song không vượt được giới hạn
    const counted = await prisma.authCode.updateMany({
      where: { id: record.id, attempts: { lt: RESET_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (!counted.count) {
      return res.status(429).json({ message: "Bạn đã nhập sai quá nhiều lần. Hãy gửi lại mã mới." });
    }
    const expected = Buffer.from(record.codeHash, "hex");
    const actual = Buffer.from(hashCode(user.id, code), "hex");
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
      return res.status(400).json({ message: BAD_CODE });
    }

    const hashed = await bcrypt.hash(password, 10);
    // Mã chỉ dùng được một lần
    const used = await prisma.authCode.deleteMany({ where: { id: record.id } });
    if (!used.count) return res.status(400).json({ message: BAD_CODE });
    await prisma.user.update({
      where: { id: user.id },
      // Nhận được mã nghĩa là email đúng là của họ
      data: { password: hashed, isVerified: true, verificationToken: null },
    });
    await prisma.authCode.deleteMany({ where: { userId: user.id } });

    return res.json({ message: "Đã đổi mật khẩu. Bạn có thể đăng nhập ngay.", email: user.email });
  } catch (error) {
    return handleError(res, error, "Reset password error");
  }
};
