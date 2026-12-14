// Tính năng đã mở khóa của một người dùng, cho các nơi phải chặn ở máy chủ.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");

async function hasFeature(userId, feature) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { unlockedFeatures: true } });
  return Boolean(user?.unlockedFeatures.includes(feature));
}

/** Lỗi 403 kèm mã để web mở hộp thoại mở khóa thay vì chỉ báo lỗi. */
const lockedError = (feature, message) => new HttpError(403, message, { code: "FEATURE_LOCKED", feature });

module.exports = { hasFeature, lockedError };
