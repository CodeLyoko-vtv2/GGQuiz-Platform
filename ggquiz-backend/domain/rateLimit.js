/**
 * Bộ đếm giới hạn tần suất (thuần, không I/O): cửa sổ trượt cố định theo khóa.
 * `hit(key)` ghi một lượt; `check(key)` cho biết còn được thử hay phải chờ bao lâu.
 * Bộ nhớ nằm trong tiến trình (mất khi khởi động lại), đủ để chặn dò mật khẩu và gửi thư dồn dập.
 */
function createLimiter({ windowMs, max, now = () => Date.now() }) {
  const entries = new Map(); // key -> { count, resetAt }

  const live = (key) => {
    const entry = entries.get(key);
    if (!entry) return null;
    if (entry.resetAt <= now()) {
      entries.delete(key);
      return null;
    }
    return entry;
  };

  return {
    /** { allowed, retryAfterMs } — không ghi lượt. */
    check(key) {
      const entry = live(key);
      if (!entry || entry.count < max) return { allowed: true, retryAfterMs: 0 };
      return { allowed: false, retryAfterMs: entry.resetAt - now() };
    },
    /** Ghi một lượt (thất bại hoặc yêu cầu, tùy chính sách của middleware). */
    hit(key) {
      const entry = live(key);
      if (entry) entry.count += 1;
      else entries.set(key, { count: 1, resetAt: now() + windowMs });
    },
    reset(key) {
      entries.delete(key);
    },
    /** Dọn khóa đã hết hạn để bộ nhớ không phình mãi. */
    prune() {
      const time = now();
      entries.forEach((entry, key) => {
        if (entry.resetAt <= time) entries.delete(key);
      });
    },
    get size() {
      return entries.size;
    },
  };
}

const DEFAULT_WINDOW_MINUTES = 15;
// Ngưỡng rộng để người dùng gõ nhầm hay demo trước hội đồng không bị khóa; chỉ chặn việc dò hàng loạt
const DEFAULT_FAILED_ATTEMPTS = 30;
const DEFAULT_MAIL_REQUESTS = 12;

const positiveInt = (raw, fallback) => {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

/** Đọc cấu hình từ biến môi trường. RATE_LIMIT=off tắt hẳn (kiểm thử tải, máy phát triển). */
function readRateLimitConfig(env = process.env) {
  return {
    enabled: String(env.RATE_LIMIT || "").toLowerCase() !== "off",
    windowMs: positiveInt(env.RATE_LIMIT_WINDOW_MINUTES, DEFAULT_WINDOW_MINUTES) * 60 * 1000,
    failedAttempts: positiveInt(env.RATE_LIMIT_FAILED_ATTEMPTS, DEFAULT_FAILED_ATTEMPTS),
    mailRequests: positiveInt(env.RATE_LIMIT_MAIL_REQUESTS, DEFAULT_MAIL_REQUESTS),
  };
}

/** "Thử lại sau 3 phút" làm tròn lên, tối thiểu 1 phút. */
function waitText(retryAfterMs) {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60000));
  return `${minutes} phút`;
}

module.exports = { createLimiter, readRateLimitConfig, waitText, DEFAULT_WINDOW_MINUTES, DEFAULT_FAILED_ATTEMPTS, DEFAULT_MAIL_REQUESTS };
