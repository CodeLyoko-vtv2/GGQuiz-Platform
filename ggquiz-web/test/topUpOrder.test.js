import test from "node:test";
import assert from "node:assert/strict";
import { canResume, displayStatus, formatCountdown, isFinalTopUpStatus, secondsLeft } from "../src/domain/topUpOrder.js";

const NOW = Date.parse("2026-12-18T10:00:00Z");
const order = (status, offsetMs) => ({ status, expiresAt: new Date(NOW + offsetMs).toISOString() });

test("chỉ PENDING là chưa có kết quả cuối", () => {
  assert.equal(isFinalTopUpStatus("PENDING"), false);
  for (const status of ["PAID", "EXPIRED", "CANCELLED"]) assert.equal(isFinalTopUpStatus(status), true);
});

test("đếm ngược làm tròn lên và không bao giờ âm", () => {
  assert.equal(secondsLeft(new Date(NOW + 1500).toISOString(), NOW), 2);
  assert.equal(secondsLeft(new Date(NOW - 5000).toISOString(), NOW), 0);
  assert.equal(secondsLeft("không phải ngày", NOW), 0);
  assert.equal(formatCountdown(0), "00:00");
  assert.equal(formatCountdown(65), "01:05");
  assert.equal(formatCountdown(15 * 60), "15:00");
  assert.equal(formatCountdown(-3), "00:00");
});

test("đơn chờ mà đồng hồ về 0 hiển thị là hết hạn, đơn đã trả giữ nguyên", () => {
  assert.equal(displayStatus(order("PENDING", 60_000), NOW), "PENDING");
  assert.equal(displayStatus(order("PENDING", -1), NOW), "EXPIRED");
  assert.equal(displayStatus(order("PAID", -1), NOW), "PAID");
  assert.equal(canResume(order("PENDING", 60_000), NOW), true);
  assert.equal(canResume(order("PENDING", 0), NOW), false);
  assert.equal(canResume(order("PAID", 60_000), NOW), false);
});
