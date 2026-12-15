const test = require("node:test");
const assert = require("node:assert/strict");
const rules = require("../domain/checkin");
const { coinOfXp } = require("../domain/rewards");

// pick giả: luôn trả giá trị cố định (0 = trúng mọi tỉ lệ rơi, n-1 = trượt hết)
const lucky = () => 0;
const unlucky = (n) => n - 1;

test("rương 5 ngày chỉ có GGCoin", () => {
  assert.deepEqual(rules.rollChest("day5", lucky), { coin: Math.round(rules.DAILY_COIN * 1.5), keys: 0, eggs: {} });
});

test("Chìa khóa là vật phẩm hiếm: chỉ rơi khi may mắn", () => {
  assert.equal(rules.rollChest("day12", lucky).keys, 1);
  assert.equal(rules.rollChest("day12", unlucky).keys, 0);
});

test("rương 21 ngày luôn có trứng, hiếm khi là trứng hiếm", () => {
  assert.deepEqual(rules.rollChest("day21", lucky).eggs, { rare: 1 });
  assert.deepEqual(rules.rollChest("day21", unlucky).eggs, { common: 1 });
});

test("rương sinh nhật cho trứng thường thay vì trợ thủ", () => {
  const loot = rules.rollChest("birthday", unlucky);
  assert.equal(loot.coin, rules.BIRTHDAY_COIN);
  assert.deepEqual(loot.eggs, { common: 1 });
});

test("chuỗi điểm danh và mốc rương", () => {
  assert.equal(rules.nextStreak(4, "2026-12-14", "2026-12-14"), 5);
  assert.equal(rules.nextStreak(4, "2026-12-12", "2026-12-14"), 1);
  assert.equal(rules.chestForStreak(5), "day5");
  assert.equal(rules.chestForStreak(26), "day5");
  assert.equal(rules.chestForStreak(6), null);
});

test("GGCoin từ học tập chỉ bằng 40% XP", () => {
  assert.equal(coinOfXp(25), 10);
  assert.equal(coinOfXp(80), 32);
  assert.equal(coinOfXp(-5), 0);
});
