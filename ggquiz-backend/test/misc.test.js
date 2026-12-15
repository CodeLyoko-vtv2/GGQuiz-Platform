const test = require("node:test");
const assert = require("node:assert/strict");
const cosmetics = require("../domain/cosmetics");
const deletion = require("../domain/accountDeletion");
const achievements = require("../domain/achievements");
const { hmacHex, sameHex } = require("../services/payments/signing");

test("mặc đồ trang trí: đúng ô và phải sở hữu", () => {
  const owned = ["frame_ember", "acc_crown"];
  assert.deepEqual(cosmetics.equip({}, owned, "frame", "frame_ember"), { frame: "frame_ember" });
  assert.deepEqual(cosmetics.equip({ frame: "frame_ember" }, owned, "frame", null), {});
  assert.throws(() => cosmetics.equip({}, owned, "frame", "frame_frost"), /chưa sở hữu/);
  assert.throws(() => cosmetics.equip({}, owned, "pedestal", "frame_ember"), /không hợp/);
  assert.deepEqual(cosmetics.cleanEquipped({ frame: "frame_frost", accessory: "acc_crown" }, owned), { accessory: "acc_crown" });
});

test("xóa tài khoản: 7 ngày khôi phục và từ khóa xác nhận", () => {
  const asked = new Date("2026-12-01T00:00:00Z");
  assert.equal(deletion.canRestore(asked, new Date("2026-12-07T23:59:00Z")), true);
  assert.equal(deletion.canRestore(asked, new Date("2026-12-08T00:00:01Z")), false);
  assert.equal(deletion.confirmMatches("  xóa   tài khoản "), true);
  assert.equal(deletion.confirmMatches("XOA TAI KHOAN"), true);
  assert.equal(deletion.confirmMatches("XÓA"), false);
});

test("khung giờ vàng 05:00 – 07:00 và đếm buổi sáng khác nhau", () => {
  assert.equal(achievements.isDawnMinute(300), true);
  assert.equal(achievements.isDawnMinute(419), true);
  assert.equal(achievements.isDawnMinute(420), false);
  assert.equal(achievements.isDawnMinute(23 * 60 + 30), false);
  const mornings = achievements.countMornings([
    "2026-12-10T22:05:00Z",
    "2026-12-10T22:50:00Z",
    "2026-12-11T22:10:00Z",
    "2026-12-13T23:30:00Z",
  ]);
  assert.equal(mornings, 3);
  const keys = achievements.ACHIEVEMENTS.map((item) => item.key);
  assert.ok(!keys.includes("badge:night-owl"));
  assert.ok(keys.includes("badge:dawn-warrior"));
});

test("so chữ ký webhook không chấp nhận chữ ký sai hoặc rỗng", () => {
  const signature = hmacHex("secret", "body");
  assert.equal(sameHex(signature, hmacHex("secret", "body")), true);
  assert.equal(sameHex(signature, hmacHex("other", "body")), false);
  assert.equal(sameHex("", ""), false);
  assert.equal(sameHex(undefined, signature), false);
});

test("cổng mô phỏng: webhook tự ký thì qua, sửa thân thì bị chặn", () => {
  const mock = require("../services/payments/mockProvider");
  const order = { orderCode: "123", amount: 50000 };
  const webhook = mock.simulatedWebhook(order);
  const event = mock.parseWebhook(webhook);
  assert.equal(event.orderCode, "123");
  assert.equal(event.paid, true);
  const tampered = { ...webhook, rawBody: Buffer.from(webhook.rawBody.toString().replace("50000", "5")) };
  assert.throws(() => mock.parseWebhook(tampered), /chữ ký/);
});

test("chữ ký PayOS: khóa xếp A→Z", () => {
  process.env.PAYOS_CHECKSUM_KEY = "k";
  const payos = require("../services/payments/payosProvider");
  assert.equal(payos.signData({ b: 2, a: 1 }), hmacHex("k", "a=1&b=2"));
  assert.equal(payos.signData({ a: null }), hmacHex("k", "a="));
});
