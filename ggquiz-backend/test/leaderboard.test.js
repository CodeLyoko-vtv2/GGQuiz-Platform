const test = require("node:test");
const assert = require("node:assert/strict");
const { weekStartKey, weekStart, rankWeekly, readPeriod } = require("../domain/leaderboard");
const { rankResources, rankTrending } = require("../domain/popularity");

test("tuần bắt đầu từ thứ Hai", () => {
  assert.equal(weekStartKey("2026-12-14"), "2026-12-14"); // thứ Hai
  assert.equal(weekStartKey("2026-12-15"), "2026-12-14"); // thứ Ba
  assert.equal(weekStartKey("2026-12-20"), "2026-12-14"); // Chủ nhật
  assert.equal(weekStartKey("2026-12-21"), "2026-12-21");
  assert.equal(weekStartKey("2027-01-01"), "2026-12-28"); // qua năm
});

test("mốc đầu tuần là 0 giờ thứ Hai giờ Việt Nam", () => {
  assert.equal(weekStart(new Date("2026-12-15T10:00:00Z")).toISOString(), "2026-12-13T17:00:00.000Z");
  // 23:30 Chủ nhật giờ UTC đã là sáng thứ Hai ở Việt Nam
  assert.equal(weekStart(new Date("2026-12-20T18:30:00Z")).toISOString(), "2026-12-20T17:00:00.000Z");
});

test("bảng tuần: XP tuần giảm dần, rồi tên, rồi id; bỏ người chưa có XP", () => {
  const ranked = rankWeekly([
    { id: 3, displayName: "Bình", weeklyXp: 50 },
    { id: 1, displayName: "An", weeklyXp: 50 },
    { id: 2, displayName: "Chi", weeklyXp: 120 },
    { id: 4, displayName: "Dũng", weeklyXp: 0 },
  ]);
  assert.deepEqual(ranked.map((row) => [row.id, row.position]), [[2, 1], [1, 2], [3, 3]]);
});

test("giai đoạn lạ thì về mọi thời đại", () => {
  assert.equal(readPeriod("week"), "week");
  assert.equal(readPeriod("year"), "all");
  assert.equal(readPeriod(undefined), "all");
});

const item = (id, title, metrics) => ({ id, title, metrics });

test("xếp học liệu theo từng chỉ số lần lượt, không cộng dồn", () => {
  const ranked = rankResources("studyset", [
    item(1, "B", { completions: 2, views: 100, saves: 0, shares: 0 }),
    item(2, "A", { completions: 3, views: 0, saves: 0, shares: 0 }),
    item(3, "C", { completions: 2, views: 100, saves: 1, shares: 0 }),
  ]);
  assert.deepEqual(ranked.map((row) => row.id), [2, 3, 1]);
});

test("thịnh hành 7 ngày bỏ mục không có hoạt động", () => {
  const ranked = rankTrending("bookshelf", [
    item(1, "A", { views: 0, saves: 0, shares: 0 }),
    item(2, "B", { views: 1, saves: 0, shares: 0 }),
    item(3, "C", { views: 1, saves: 2, shares: 0 }),
  ]);
  assert.deepEqual(ranked.map((row) => row.id), [3, 2]);
});
