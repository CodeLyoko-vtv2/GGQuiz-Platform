const test = require("node:test");
const assert = require("node:assert/strict");
const shop = require("../domain/shop");

test("chỉ còn ba gói VIP", () => {
  assert.deepEqual(Object.keys(shop.VIP_PACKS), ["vip1", "vip2", "vip3"]);
});

test("gói đã ngừng bán vẫn giữ quyền lợi cho người đã mua", () => {
  assert.deepEqual(shop.ownedFeatures(["vip5"]).sort(), [...shop.GAMES, "vip5"].sort());
  assert.equal(shop.hasAdFree(["vip4"]), true);
  assert.equal(shop.hasAdFree(["game_bang_bang"]), false);
});

test("gói nào cũng rẻ hơn mua lẻ, gói to giảm nhiều hơn", () => {
  const discounts = Object.keys(shop.VIP_PACKS).map((id) => shop.quotePack(id).discount);
  for (const discount of discounts) assert.ok(discount > 0 && discount < 100);
  assert.deepEqual([...discounts].sort((a, b) => a - b), discounts);
});

test("đã có trò nào thì giá gói trừ phần đó, giữ tỉ lệ giảm", () => {
  const full = shop.quotePack("vip2");
  const partial = shop.quotePack("vip2", ["game_bang_bang"]);
  assert.ok(partial.price < full.price);
  assert.equal(partial.discount, full.discount);
  assert.equal(shop.quotePack("vip2", ["vip2"]).owned, true);
});

test("đổi mảnh chìa khóa cũ: 10 mảnh một chìa, mảnh lẻ hoàn GGCoin", () => {
  assert.deepEqual(shop.convertLegacyShards(23), { keys: 2, refund: 180 });
  assert.deepEqual(shop.convertLegacyShards(0), { keys: 0, refund: 0 });
  assert.deepEqual(shop.convertLegacyShards(-4), { keys: 0, refund: 0 });
});

test("nạp đầu nhân đôi phần gốc, gói lớn có thưởng", () => {
  const pack = shop.findTopUpPack("p100");
  assert.deepEqual(shop.topUpCoins(pack, false), { base: 1000, bonus: 150, firstBonus: 0, total: 1150 });
  assert.deepEqual(shop.topUpCoins(pack, true), { base: 1000, bonus: 150, firstBonus: 1000, total: 2150 });
  assert.equal(shop.findTopUpPack(50000).id, "p50");
  assert.equal(shop.findTopUpPack("p999"), null);
});

test("trò chơi chỉ là bốn trò bị khóa", () => {
  assert.equal(shop.isGame("game_magic_duel"), true);
  assert.equal(shop.isGame("vip1"), false);
});
