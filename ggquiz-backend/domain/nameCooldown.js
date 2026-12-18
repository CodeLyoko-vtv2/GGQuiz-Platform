// Tên hiển thị đổi được 7 ngày một lần, @username 30 ngày một lần. Web tính đồng hồ đếm ngược
// bằng đúng các số này (ggquiz-web/src/domain/nameCooldown.js).

const COOLDOWN_DAYS = { displayName: 7, username: 30 };

/** Mốc được đổi tiếp, hoặc null nếu đổi được ngay. */
function lockedUntil(updatedAt, field, now = new Date()) {
  if (!updatedAt) return null;
  const until = new Date(new Date(updatedAt).getTime() + COOLDOWN_DAYS[field] * 86400000);
  return until > now ? until : null;
}

module.exports = { COOLDOWN_DAYS, lockedUntil };
