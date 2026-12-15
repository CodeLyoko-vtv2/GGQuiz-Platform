// Luật "có được hiện quảng cáo không": thuần, không đụng DOM hay bộ nhớ trình duyệt.

/** Đã mua Gói VIP nào thì không còn quảng cáo. `adFree` do máy chủ trả; thiếu (bản cũ) thì nhìn mã gói. */
export const isAdFree = (user) =>
  user?.adFree ?? (user?.unlockedFeatures || []).some((id) => String(id).startsWith("vip"));

export const canShowAd = ({ adFree, now, lastShownAt, minGapMs }) => !adFree && now - lastShownAt >= minGapMs;

/** Lần đánh dấu này có làm số chặng đã xong vượt mốc một nửa hành trang không. */
export function crossesHalf(items, itemId, completed) {
  if (!completed || items.length < 2) return false;
  const half = Math.ceil(items.length / 2);
  const before = items.filter((item) => item.completed && item.id !== itemId).length;
  return before < half && before + 1 >= half;
}
