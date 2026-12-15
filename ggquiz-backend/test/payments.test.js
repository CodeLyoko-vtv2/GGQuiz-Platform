const test = require("node:test");
const assert = require("node:assert/strict");
const pay = require("../domain/payments");

const dob = (day) => new Date(`${day}T00:00:00Z`);

test("tuổi tính theo ngày lịch, chưa tới sinh nhật thì chưa thêm tuổi", () => {
  assert.equal(pay.ageOn(dob("2008-12-16"), "2026-12-15"), 17);
  assert.equal(pay.ageOn(dob("2008-12-15"), "2026-12-15"), 18);
  assert.equal(pay.ageOn(null, "2026-12-15"), null);
});

test("dưới 18 tuổi hoặc chưa có ngày sinh thì có hạn mức nạp", () => {
  assert.equal(pay.isLimited(dob("2010-01-01"), "2026-12-15"), true);
  assert.equal(pay.isLimited(null, "2026-12-15"), true);
  assert.equal(pay.isLimited(dob("2000-01-01"), "2026-12-15"), false);
});

test("hạn mức ngày và tháng chặn đơn vượt mức, báo đúng phần còn lại", () => {
  const { daily, monthly } = pay.MINOR_TOP_UP_LIMITS;
  const fresh = pay.topUpAllowance(true, 0, 0);
  assert.equal(fresh.left, daily);
  assert.equal(pay.topUpBlock(fresh, daily), null);
  assert.deepEqual(pay.topUpBlock(fresh, daily + 1), { scope: "daily", left: daily });

  const nearMonth = pay.topUpAllowance(true, 0, monthly - 20000);
  assert.equal(nearMonth.left, 20000);
  assert.deepEqual(pay.topUpBlock(nearMonth, 50000), { scope: "monthly", left: 20000 });

  const adult = pay.topUpAllowance(false, 10 ** 9, 10 ** 9);
  assert.equal(adult.left, null);
  assert.equal(pay.topUpBlock(adult, 10 ** 9), null);
});

test("đối soát: tự động sau một lúc chờ, cách quãng, bấm tay thì hỏi cả đơn đã hết hạn", () => {
  const now = Date.parse("2026-12-15T10:00:00Z");
  const order = (status, agoMs) => ({ status, createdAt: new Date(now - agoMs) });
  const { autoAfterMs, minGapMs, lookbackMs } = pay.RECONCILE;
  assert.equal(pay.shouldReconcile(order("pending", autoAfterMs - 1), now, null), false);
  assert.equal(pay.shouldReconcile(order("pending", autoAfterMs - 1), now, null, true), true);
  assert.equal(pay.shouldReconcile(order("pending", autoAfterMs + 1), now, null), true);
  assert.equal(pay.shouldReconcile(order("pending", autoAfterMs + 1), now, now - minGapMs + 1), false);
  assert.equal(pay.shouldReconcile(order("expired", autoAfterMs + 1), now, null), false);
  assert.equal(pay.shouldReconcile(order("expired", autoAfterMs + 1), now, null, true), true);
  assert.equal(pay.shouldReconcile(order("paid", autoAfterMs + 1), now, null, true), false);
  assert.equal(pay.shouldReconcile(order("failed", autoAfterMs + 1), now, null, true), false);
  assert.equal(pay.shouldReconcile(order("pending", lookbackMs + 1), now, null, true), false);
});
