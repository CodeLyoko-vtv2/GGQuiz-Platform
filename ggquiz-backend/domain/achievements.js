// Danh sách thành tựu và điều kiện mở khóa. Hàm thuần túy.
// Web có bản hiển thị (tên, mô tả, hình) ở ggquiz-web/src/domain/achievements.js: sửa thì sửa cả hai.
const { addDays } = require("./time");

/** XP nhận khi mở khóa theo độ hiếm (GGCoin kèm theo tỉ lệ ở domain/rewards.js). */
const RARITY_XP = { bronze: 20, silver: 50, gold: 100, diamond: 250, legend: 500 };
const RARITIES = Object.keys(RARITY_XP);

// Huy hiệu hành vi: [mã, chỉ số, ngưỡng, độ hiếm]
const BADGES = [
  ["first-deck", "decksDone", 1, "bronze"],
  ["word-alchemist", "publicDecks", 1, "bronze"],
  ["dragon-knight", "attempts", 1, "bronze"],
  ["sharpshooter", "perfectScores", 1, "gold"],
  ["pioneer", "stagesDone", 1, "bronze"],
  ["scholar", "booksDone", 1, "silver"],
  // Khung giờ vàng buổi sáng (05:00 – 07:00). Huy hiệu "cú đêm" (23:00 – 03:00) và "Bình Minh Khởi Hành"
  // (05:00 – 07:30) đã bỏ: mã cũ còn trong cơ sở dữ liệu bị bỏ qua vì không có trong BY_KEY.
  ["dawn-warrior", "dawnSessions", 1, "silver"],
  ["dawn-keeper", "dawnMornings", 7, "gold"],
  ["torchbearer", "community", 1, "gold"],
  ["collector", "companions", 3, "diamond"],
];

// Cột mốc: nhóm -> chỉ số và [ngưỡng, độ hiếm]
const MILESTONES = {
  "day-streak": ["bestDayStreak", [[3, "bronze"], [7, "bronze"], [14, "silver"], [30, "silver"], [60, "gold"], [100, "diamond"], [180, "diamond"], [365, "legend"]]],
  "week-streak": ["bestWeekStreak", [[2, "bronze"], [4, "silver"], [8, "silver"], [12, "gold"], [24, "diamond"], [52, "legend"]]],
  decks: ["decksDone", [[1, "bronze"], [5, "bronze"], [10, "silver"], [25, "gold"], [50, "gold"], [100, "diamond"], [200, "legend"]]],
  exams: ["attempts", [[1, "bronze"], [5, "silver"], [15, "silver"], [30, "gold"], [50, "diamond"], [100, "legend"]]],
  books: ["booksDone", [[1, "bronze"], [3, "silver"], [10, "gold"], [25, "diamond"], [50, "legend"]]],
  roleplay: ["roleplayDone", [[1, "bronze"], [5, "bronze"], [15, "silver"], [30, "gold"], [60, "diamond"]]],
  backpacks: ["backpacksDone", [[1, "bronze"], [3, "silver"], [5, "gold"], [10, "diamond"], [20, "legend"]]],
};

const ACHIEVEMENTS = [
  ...BADGES.map(([id, metric, goal, rarity]) => ({ key: `badge:${id}`, group: "badge", metric, goal, rarity })),
  ...Object.entries(MILESTONES).flatMap(([group, [metric, steps]]) =>
    steps.map(([goal, rarity]) => ({ key: `${group}:${goal}`, group, metric, goal, rarity }))
  ),
];

const BY_KEY = new Map(ACHIEVEMENTS.map((item) => [item.key, item]));

const rarityRank = (key) => RARITIES.indexOf(BY_KEY.get(key)?.rarity);

/** Các thành tựu đã đủ điều kiện với bộ chỉ số `metrics`. */
const reached = (metrics) => ACHIEVEMENTS.filter((item) => (metrics[item.metric] || 0) >= item.goal);

/** Huy hiệu nổi bật nhất: hiếm nhất, cùng độ hiếm thì mới mở gần đây hơn. */
function featuredKey(rows) {
  const best = rows
    .filter((row) => BY_KEY.has(row.key))
    .sort((a, b) => rarityRank(b.key) - rarityRank(a.key) || new Date(b.unlockedAt) - new Date(a.unlockedAt))[0];
  return best?.key || null;
}

/* ---------- Chuỗi ngày và chuỗi tuần ---------- */

/** Thứ Hai của tuần chứa ngày lịch "YYYY-MM-DD". */
function weekKey(day) {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** Độ dài chuỗi dài nhất và chuỗi đang còn hiệu lực (kết thúc ở `now` hoặc kỳ ngay trước). */
function runs(keys, step, now) {
  const sorted = [...new Set(keys)].sort();
  let best = 0;
  let length = 0;
  let previous = null;
  for (const key of sorted) {
    length = previous && addDays(previous, step) === key ? length + 1 : 1;
    best = Math.max(best, length);
    previous = key;
  }
  const alive = previous === now || previous === addDays(now, -step);
  return { best, current: alive ? length : 0 };
}

/** Chuỗi ngày và chuỗi tuần từ các ngày đã điểm danh; `today` là "YYYY-MM-DD". */
function streaksOf(days, today) {
  return { day: runs(days, 1, today), week: runs(days.map(weekKey), 7, weekKey(today)) };
}

/** Khung giờ vàng buổi sáng theo phút trong ngày: từ 05:00 tới trước 07:00. */
const DAWN = { from: 5 * 60, to: 7 * 60 };
const isDawnMinute = (minute) => minute >= DAWN.from && minute < DAWN.to;

/**
 * Số buổi sáng khác nhau trong danh sách mốc học thuộc khung giờ vàng. Hai buổi sáng khác ngày cách nhau gần
 * một ngày, còn các lần học cùng một buổi sáng chỉ cách nhau dưới 2 giờ, nên tách cụm khi khoảng cách > 12 giờ
 * (không cần biết múi giờ của người học).
 */
function countMornings(instants) {
  const times = instants.map((value) => new Date(value).getTime()).sort((a, b) => a - b);
  let count = 0;
  let last = -Infinity;
  for (const time of times) {
    if (time - last > 12 * 3600000) count += 1;
    last = time;
  }
  return count;
}

module.exports = {
  RARITY_XP,
  ACHIEVEMENTS,
  BY_KEY,
  DAWN,
  isDawnMinute,
  countMornings,
  reached,
  featuredKey,
  weekKey,
  streaksOf,
};
