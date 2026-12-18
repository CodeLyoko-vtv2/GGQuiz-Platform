// Bảng xếp hạng người học theo giai đoạn (hàm thuần túy, kiểm thử ở test/leaderboard.test.js).
// "Mọi thời đại" xếp theo tổng XP; "Tuần này" xếp theo XP kiếm được từ 0 giờ thứ Hai (giờ Việt Nam)
// để người mới cũng có một cuộc đua công bằng mỗi tuần.
const { dayKey, startOfDay, weekStartKey, DEFAULT_TIME_ZONE } = require("./time");

const PERIODS = ["all", "week"];

const readPeriod = (value) => (PERIODS.includes(value) ? value : "all");

/** Mốc thật bắt đầu tuần hiện tại (giờ Việt Nam, giống điểm danh). */
function weekStart(now = new Date()) {
  return startOfDay(weekStartKey(dayKey(now, DEFAULT_TIME_ZONE)), DEFAULT_TIME_ZONE);
}

const collator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

/**
 * Xếp hạng tuần: `players` là [{ id, displayName, weeklyXp, ... }]. XP tuần giảm dần, rồi tên A→Z, rồi id;
 * người chưa kiếm XP nào trong tuần không có mặt. Trả về bản sao kèm `position` từ 1.
 */
function rankWeekly(players) {
  return players
    .filter((player) => player.weeklyXp > 0)
    .sort(
      (a, b) =>
        b.weeklyXp - a.weeklyXp || collator.compare(a.displayName || "", b.displayName || "") || a.id - b.id
    )
    .map((player, index) => ({ ...player, position: index + 1 }));
}

module.exports = { PERIODS, readPeriod, weekStartKey, weekStart, rankWeekly };
