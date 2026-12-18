// Quy tắc nạp GGCoin không phụ thuộc cổng thanh toán. Hàm thuần túy, kiểm thử ở test/payments.test.js.
//
// Bảo vệ người học dưới 18 tuổi: tổng tiền nạp trong một ngày và một tháng (giờ Việt Nam) có hạn mức.
// Tài khoản chưa có ngày sinh cũng chịu hạn mức này. Đơn đang chờ thanh toán (chưa hết hạn) được tính vào
// hạn mức, để không thể mở nhiều đơn cùng lúc rồi trả hết.
//
// Đối soát: đơn còn "pending" thì hỏi lại cổng thanh toán, phòng khi webhook đến trễ hoặc thất lạc.

const ADULT_AGE = 18;
// Đơn vị: đồng
const MINOR_TOP_UP_LIMITS = { daily: 100000, monthly: 300000 };

// Tự đối soát khi web hỏi trạng thái một đơn đã chờ quá `autoAfterMs`; mỗi đơn cách nhau ít nhất `minGapMs`.
// Người dùng bấm "Kiểm tra trạng thái giao dịch" được hỏi lại đơn tạo trong vòng `lookbackMs`.
const RECONCILE = { autoAfterMs: 20 * 1000, minGapMs: 8 * 1000, lookbackMs: 24 * 60 * 60 * 1000 };

/** Số tuổi tròn vào ngày lịch `day` ("YYYY-MM-DD"); `dateOfBirth` lưu là 0 giờ UTC. Null khi chưa có ngày sinh. */
function ageOn(dateOfBirth, day) {
  if (!dateOfBirth) return null;
  const born = new Date(dateOfBirth).toISOString().slice(0, 10);
  const [by, bm, bd] = born.split("-").map(Number);
  const [y, m, d] = day.split("-").map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

/** Có áp hạn mức nạp không: dưới 18 tuổi, hoặc chưa có ngày sinh. */
function isLimited(dateOfBirth, day) {
  const age = ageOn(dateOfBirth, day);
  return age === null || age < ADULT_AGE;
}

/**
 * Hạn mức còn lại. `usedToday` / `usedMonth`: số tiền đã nạp hoặc đang chờ trả trong ngày / tháng.
 * Trả về { limited, daily, monthly, left } với `left` là số tiền tối đa còn được nạp lúc này (null = không giới hạn).
 */
function topUpAllowance(limited, usedToday, usedMonth) {
  if (!limited) return { limited: false, daily: null, monthly: null, left: null };
  const daily = { limit: MINOR_TOP_UP_LIMITS.daily, used: usedToday, left: Math.max(0, MINOR_TOP_UP_LIMITS.daily - usedToday) };
  const monthly = {
    limit: MINOR_TOP_UP_LIMITS.monthly,
    used: usedMonth,
    left: Math.max(0, MINOR_TOP_UP_LIMITS.monthly - usedMonth),
  };
  return { limited: true, daily, monthly, left: Math.min(daily.left, monthly.left) };
}

/** Hạn mức nào chặn một đơn `amount` đồng: null nếu được nạp, ngược lại { scope: "daily" | "monthly", left }. */
function topUpBlock(allowance, amount) {
  if (!allowance.limited) return null;
  if (amount > allowance.daily.left) return { scope: "daily", left: allowance.daily.left };
  if (amount > allowance.monthly.left) return { scope: "monthly", left: allowance.monthly.left };
  return null;
}

/**
 * Có nên hỏi lại cổng về đơn này không. `lastCheckedAt`: lần hỏi gần nhất (ms) hoặc null;
 * `manual`: người dùng tự bấm kiểm tra (không cần đợi `autoAfterMs`).
 */
function shouldReconcile(order, now, lastCheckedAt, manual = false) {
  const created = new Date(order.createdAt).getTime();
  // Đơn đã trả, hoặc hỏng (sai số tiền, không tạo được phiên ở cổng) thì không hỏi nữa
  if (order.status === "paid" || order.status === "failed") return false;
  if (now - created > RECONCILE.lookbackMs) return false;
  // Đơn đã hủy / hết hạn chỉ hỏi lại khi người dùng tự bấm: tiền có thể đã về sau khi đơn hết hạn
  if (order.status !== "pending" && !manual) return false;
  if (!manual && now - created < RECONCILE.autoAfterMs) return false;
  return lastCheckedAt === null || now - lastCheckedAt >= RECONCILE.minGapMs;
}

module.exports = {
  ADULT_AGE,
  MINOR_TOP_UP_LIMITS,
  RECONCILE,
  ageOn,
  isLimited,
  topUpAllowance,
  topUpBlock,
  shouldReconcile,
};
