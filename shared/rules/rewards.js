// Bảng thưởng XP. GGCoin nhận kèm bằng COIN_PER_XP lần số XP, làm tròn (cộng thêm thưởng lên hạng ở ranks.js).
// `perDay` là giới hạn số lần được thưởng mỗi ngày (giờ Việt Nam) để chặn cày ảo.
export const REWARDS = {
  CREATE_SET: { xp: 25, perDay: 5, minItems: 5 },
  SET_COMPLETE: { xp: 30, perDay: 10, minItems: 5 },
  CREATE_EXAM: { xp: 35, perDay: 5, minItems: 5 },
  PRACTICE: { xp: 25, perDay: 5, minItems: 5, passRatio: 0.5 },
  CREATE_BACKPACK: { xp: 30, perDay: 3 },
  BACKPACK_COMPLETE: { xp: 80, perDay: 3 },
  // Vượt một chặng hành trang đã xác thực; một lần cho mỗi học liệu
  STAGE_COMPLETE: { xp: 15, perDay: 10 },
  BOOK_COMPLETE: { xp: 50 },
  // Một buổi luyện hội thoại đủ số câu
  ROLEPLAY: { xp: 25, perDay: 3 },
};

export const COIN_PER_XP = 0.4;
export const coinOfXp = (xp) => Math.round(Math.max(0, xp) * COIN_PER_XP);

export const SAVE_THRESHOLDS = [5, 15, 30, 50, 100];
export const SAVE_MILESTONES = {
  studyset: { xp: [50, 120, 250, 450, 900], every100: 1000 },
  exam: { xp: [60, 150, 300, 550, 1100], every100: 1200 },
  folder: { xp: [60, 150, 300, 550, 1100], every100: 1200 },
};

/** Các mốc lượt lưu đã đạt với tổng `total`: [{ threshold, xp }]. */
export function reachedMilestones(category, total) {
  const rule = SAVE_MILESTONES[category];
  const reached = SAVE_THRESHOLDS.map((threshold, i) => ({ threshold, xp: rule.xp[i] })).filter(
    (item) => total >= item.threshold
  );
  for (let threshold = 200; threshold <= total; threshold += 100) {
    reached.push({ threshold, xp: rule.every100 });
  }
  return reached;
}

/** Mốc kế tiếp chưa đạt: { threshold, xp }. */
export function nextMilestone(category, total) {
  const index = SAVE_THRESHOLDS.findIndex((threshold) => total < threshold);
  const rule = SAVE_MILESTONES[category];
  if (index >= 0) return { threshold: SAVE_THRESHOLDS[index], xp: rule.xp[index] };
  return { threshold: (Math.floor(total / 100) + 1) * 100, xp: rule.every100 };
}
