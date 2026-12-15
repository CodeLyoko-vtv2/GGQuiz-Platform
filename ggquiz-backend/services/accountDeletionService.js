// Yêu cầu xóa tài khoản, khôi phục khi đăng nhập lại trong 7 ngày, và dọn tài khoản đã quá hạn.
const bcrypt = require("bcryptjs");
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const rules = require("../domain/accountDeletion");

const PURGE_EVERY_MS = 60 * 60 * 1000;

/** Bước cuối của xác nhận 2 bước: đúng mật khẩu hiện tại và gõ đúng từ khóa. */
async function requestDeletion(userId, body = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, password: true } });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
  if (!(await bcrypt.compare(String(body.password || ""), user.password))) {
    throw new HttpError(400, "Mật khẩu hiện tại không đúng");
  }
  if (!rules.confirmMatches(body.confirm)) {
    throw new HttpError(400, `Gõ chính xác "${rules.CONFIRM_WORD}" để xác nhận`);
  }
  const requestedAt = new Date();
  await prisma.user.update({ where: { id: userId }, data: { deletionRequestedAt: requestedAt } });
  return {
    message: `Tài khoản sẽ bị xóa vĩnh viễn sau ${rules.GRACE_DAYS} ngày. Đăng nhập lại trước thời điểm đó để khôi phục.`,
    purgeAt: rules.purgeAt(requestedAt).toISOString(),
  };
}

/**
 * Gọi khi đăng nhập thành công: còn hạn thì hủy yêu cầu xóa (trả true), quá hạn thì ném lỗi như tài khoản
 * không còn tồn tại (việc dọn sẽ xóa hẳn ở lần chạy kế tiếp).
 */
async function restoreOnLogin(user) {
  if (!user.deletionRequestedAt) return false;
  if (!rules.canRestore(user.deletionRequestedAt)) throw new HttpError(401, "Email hoặc mật khẩu không đúng");
  await prisma.user.update({ where: { id: user.id }, data: { deletionRequestedAt: null } });
  return true;
}

/** Xóa hẳn các tài khoản đã quá 7 ngày. Ràng buộc khóa ngoại chặn thì ẩn danh hóa thay vì xóa. */
async function purgeExpired(now = new Date()) {
  const cutoff = new Date(now.getTime() - rules.GRACE_DAYS * 86400000);
  const due = await prisma.user.findMany({
    where: { deletionRequestedAt: { lte: cutoff } },
    select: { id: true },
    take: 50,
  });
  for (const { id } of due) {
    try {
      await prisma.user.delete({ where: { id } });
    } catch (error) {
      console.error(`Purge user ${id} failed, anonymizing instead:`, error.code || error.message);
      await prisma.user
        .update({
          where: { id },
          data: {
            status: "deleted",
            displayName: "Tài khoản đã xóa",
            username: `deleted_${id}`,
            email: `deleted-${id}@ggquiz.invalid`,
            password: "",
            dateOfBirth: null,
            deletionRequestedAt: null,
          },
        })
        .catch((inner) => console.error(`Anonymize user ${id} failed:`, inner.message));
    }
  }
  return due.length;
}

/** Chạy dọn định kỳ trong tiến trình máy chủ (tắt bằng ACCOUNT_PURGE=off). */
function schedulePurge() {
  if (process.env.ACCOUNT_PURGE === "off") return;
  const run = () => purgeExpired().catch((error) => console.error("Account purge error:", error.message));
  setTimeout(run, 30 * 1000).unref();
  setInterval(run, PURGE_EVERY_MS).unref();
}

module.exports = { requestDeletion, restoreOnLogin, purgeExpired, schedulePurge };
