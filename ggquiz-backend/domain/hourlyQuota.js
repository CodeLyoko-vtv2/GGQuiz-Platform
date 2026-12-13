// Hạn mức gửi thư trong một giờ cho mỗi tài khoản, giữ trong bộ nhớ (đủ cho một máy chủ).
const WINDOW_MS = 60 * 60 * 1000;

/** `limit` <= 0 là không giới hạn. reserve() trả về hàm hoàn lượt, hoặc null khi vượt hạn mức. */
function createHourlyQuota(limit) {
  const log = new Map();

  return {
    limit,
    /** Giữ chỗ trước khi gửi để nhiều yêu cầu cùng lúc không vượt được hạn mức. */
    reserve(userId, count, now = Date.now()) {
      if (!(limit > 0)) return () => {};
      const recent = (log.get(userId) || []).filter((time) => now - time < WINDOW_MS);
      if (recent.length + count > limit) {
        log.set(userId, recent);
        return null;
      }
      log.set(userId, [...recent, ...Array(count).fill(now)]);
      // Gửi hỏng thì trả lại lượt
      return (failed) => {
        const list = log.get(userId) || [];
        for (let i = 0; i < failed; i += 1) {
          const index = list.lastIndexOf(now);
          if (index >= 0) list.splice(index, 1);
        }
      };
    },
  };
}

module.exports = { createHourlyQuota };
