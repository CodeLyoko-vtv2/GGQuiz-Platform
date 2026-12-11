// Tạo tài khoản bằng email và mật khẩu.
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { findUserByEmail } = require("./users");
const { USERNAME_TAKEN, isUsernameConflict } = require("./userService");
const rules = require("../domain/usernameValidator");

const isPendingVerification = (user) => !user.isVerified && Boolean(user.verificationToken);

/**
 * Kiểm tra dữ liệu đăng ký (email, mật khẩu đã được controller kiểm tra định dạng) rồi tạo
 * tài khoản chờ xác nhận. `verifyExpiresAt` là hạn của liên kết xác nhận.
 */
async function createPendingUser({ displayName: rawName, username: rawUsername, email, password, verifyExpiresAt }) {
  const displayName = rules.normalizeDisplayName(rawName);
  const username = rules.normalizeUsername(rawUsername);
  const invalidName = rules.displayNameError(displayName);
  if (invalidName) throw new HttpError(400, invalidName, { field: "displayName" });
  const invalidUsername = rules.usernameError(username);
  if (invalidUsername) throw new HttpError(400, invalidUsername, { field: "username" });

  const existing = await findUserByEmail(prisma, email);
  if (existing) {
    const pending = isPendingVerification(existing);
    throw new HttpError(
      409,
      pending
        ? "Email này đã đăng ký nhưng chưa xác nhận. Hãy mở hộp thư hoặc gửi lại email xác nhận."
        : "Email đã được sử dụng",
      { requiresVerification: pending, email: existing.email }
    );
  }
  const taken = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (taken) throw new HttpError(409, USERNAME_TAKEN, { field: "username" });

  const verificationToken = crypto.randomBytes(32).toString("hex");
  try {
    return await prisma.user.create({
      data: {
        displayName,
        username,
        email,
        password: await bcrypt.hash(password, 10),
        isVerified: false,
        verificationToken,
        authCodes: { create: { purpose: "verify", expiresAt: verifyExpiresAt } },
      },
    });
  } catch (error) {
    if (isUsernameConflict(error)) throw new HttpError(409, USERNAME_TAKEN, { field: "username" });
    if (error?.code === "P2002") throw new HttpError(409, "Email đã được sử dụng");
    throw error;
  }
}

module.exports = { isPendingVerification, createPendingUser };
