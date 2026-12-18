// Dáng vẻ của Siêu thú theo tiến độ: thuần, không import gì (kiểm thử: test/companionLook.test.js).

export const MAX_LEVEL = 60;

/** Bậc màu theo số sao: 1–3 nguyên bản, 4–6 bạch ngân, 7–9 hoàng kim, 10 huyền thoại (cầu vồng). */
export const starTier = (stars) => (stars >= 10 ? "mythic" : stars >= 7 ? "royal" : stars >= 4 ? "argent" : "base");

/** Còn Cường hóa (quá tải) không. */
export const isCharged = (companion, now = Date.now()) =>
  Boolean(companion?.overchargeExpiresAt) && Date.parse(companion.overchargeExpiresAt) > now;

/**
 * Dáng vẻ của một Siêu thú đang sở hữu: `scale` 0.78 (cấp 1) đến 1 (cấp tối đa), `tier` theo sao,
 * `charged` khi Cường hóa. Không có Siêu thú (ảnh cửa hàng) thì giữ cỡ và màu gốc.
 */
export function lookOf(companion, now = Date.now()) {
  if (!companion || !companion.level) return { scale: null, tier: "base", charged: false };
  const level = Math.min(MAX_LEVEL, Math.max(1, companion.effectiveLevel || companion.level));
  return {
    scale: Number((0.78 + (0.22 * (level - 1)) / (MAX_LEVEL - 1)).toFixed(3)),
    tier: starTier(companion.stars || 1),
    charged: isCharged(companion, now),
  };
}
