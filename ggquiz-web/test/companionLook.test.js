import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_LEVEL, isCharged, lookOf, starTier } from "../src/domain/companionLook.js";

test("Cấp càng cao Siêu thú càng to: 0.78 ở cấp 1, 1 ở cấp tối đa", () => {
  assert.equal(lookOf({ level: 1, stars: 1 }).scale, 0.78);
  assert.equal(lookOf({ level: MAX_LEVEL, stars: 1 }).scale, 1);
  assert.ok(lookOf({ level: 30, stars: 1 }).scale > 0.78 && lookOf({ level: 30, stars: 1 }).scale < 1);
  assert.equal(lookOf({ level: 999, stars: 1 }).scale, 1);
});

test("Cường hóa dùng cấp hiệu lực (tối đa) và tỏa hào quang", () => {
  const now = Date.parse("2026-12-15T00:00:00Z");
  const charged = { level: 5, effectiveLevel: MAX_LEVEL, stars: 2, overchargeExpiresAt: "2026-12-16T00:00:00Z" };
  assert.equal(lookOf(charged, now).scale, 1);
  assert.equal(lookOf(charged, now).charged, true);
  assert.equal(isCharged({ overchargeExpiresAt: "2026-12-14T00:00:00Z" }, now), false);
});

test("Bậc màu theo sao", () => {
  assert.deepEqual([1, 3, 4, 6, 7, 9, 10].map(starTier), ["base", "base", "argent", "argent", "royal", "royal", "mythic"]);
});

test("Ảnh cửa hàng (không có Siêu thú) giữ cỡ và màu gốc", () => {
  assert.deepEqual(lookOf(null), { scale: null, tier: "base", charged: false });
  assert.deepEqual(lookOf({ species: "thanh-giap" }), { scale: null, tier: "base", charged: false });
});
