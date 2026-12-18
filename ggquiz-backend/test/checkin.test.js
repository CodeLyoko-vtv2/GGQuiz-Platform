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

test("rương sinh nhật cho trứng thường thay vì Siêu thú", () => {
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

test("bảng tỉ lệ rơi khớp đúng cách rương được mở", () => {
  const odds = rules.allChestOdds();
  assert.deepEqual(Object.keys(odds), rules.CHEST_KINDS);
  // Đếm thật qua cả 1000 giá trị của lượt quay tỉ lệ (pick(1000)); lượt chọn hệ số GGCoin lấy 0
  for (const kind of ["day12", "day21", "birthday"]) {
    const keyRow = odds[kind].find((row) => row.item === "key");
    let keys = 0;
    let rare = 0;
    for (let value = 0; value < 1000; value += 1) {
      const loot = rules.rollChest(kind, (n) => (n === 1000 ? value : 0));
      if (loot.keys) keys += 1;
      if (loot.eggs.rare) rare += 1;
    }
    assert.equal(keys / 1000, keyRow.chance, kind);
    assert.equal(rare / 1000, odds[kind].find((row) => row.item === "egg_rare")?.chance || 0, kind);
  }
  const coin = odds.day5[0];
  assert.equal(coin.item, "coin");
  for (let i = 0; i < 3; i += 1) {
    const got = rules.rollChest("day5", () => i).coin;
    assert.ok(got >= coin.min && got <= coin.max);
  }
  const eggs = odds.day21.filter((row) => row.item.startsWith("egg_"));
  assert.equal(eggs.reduce((sum, row) => sum + row.chance, 0), 1);
});
