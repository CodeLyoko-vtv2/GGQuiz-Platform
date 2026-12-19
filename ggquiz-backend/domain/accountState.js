// Trạng thái xác minh email của một tài khoản. Thuần, không I/O.

/**
 * Chờ xác minh = đã đăng ký nhưng chưa nhập mã hay bấm liên kết. Tài khoản cũ chưa từng có mã
 * (`verificationToken` trống) không tính: họ vẫn đăng nhập được.
 */
const isPendingVerification = (user) => !user.isVerified && Boolean(user.verificationToken);

/** Điều kiện Prisma tương ứng với isPendingVerification. */
const PENDING_VERIFICATION_WHERE = { isVerified: false, verificationToken: { not: null } };

module.exports = { isPendingVerification, PENDING_VERIFICATION_WHERE };
