import { test } from "node:test";
import assert from "node:assert/strict";
import { canShowAd, crossesHalf, isAdFree } from "../src/ads/adPolicy.js";

test("VIP (adFree từ máy chủ) không bao giờ thấy quảng cáo", () => {
  assert.equal(canShowAd({ adFree: true, now: 10_000_000, lastShownAt: 0, minGapMs: 90_000 }), false);
  assert.equal(isAdFree({ adFree: true }), true);
  assert.equal(isAdFree({ adFree: false, unlockedFeatures: ["vip3"] }), false, "máy chủ có tiếng nói cuối cùng");
});

test("Tài khoản cũ chưa có adFree thì nhìn mã gói VIP", () => {
  assert.equal(isAdFree({ unlockedFeatures: ["game_bang_bang", "vip1"] }), true);
  assert.equal(isAdFree({ unlockedFeatures: ["game_bang_bang"] }), false);
  assert.equal(isAdFree(null), false);
});

test("Hai quảng cáo cách nhau ít nhất minGapMs", () => {
  const base = { adFree: false, minGapMs: 90_000 };
  assert.equal(canShowAd({ ...base, now: 100_000, lastShownAt: 20_000 }), false);
  assert.equal(canShowAd({ ...base, now: 110_000, lastShownAt: 20_000 }), true);
});

test("Quảng cáo nửa hành trang chỉ bật đúng lần vượt mốc một nửa", () => {
  const items = [1, 2, 3, 4].map((id) => ({ id, completed: false }));
  assert.equal(crossesHalf(items, 1, true), false);
  items[0].completed = true;
  assert.equal(crossesHalf(items, 2, true), true);
  items[1].completed = true;
  assert.equal(crossesHalf(items, 3, true), false, "đã qua mốc rồi thì không bật lại");
  assert.equal(crossesHalf(items, 3, false), false, "bỏ đánh dấu không tính");
  assert.equal(crossesHalf([{ id: 1, completed: false }], 1, true), false, "hành trang một chặng không có quảng cáo");
});
