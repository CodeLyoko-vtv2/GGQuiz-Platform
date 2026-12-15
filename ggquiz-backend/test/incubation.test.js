const test = require("node:test");
const assert = require("node:assert/strict");
const inc = require("../domain/incubation");

const egg = (patch = {}) => ({ tier: "common", startDay: "2026-12-10", cared: 0, lastCareDay: null, status: "incubating", ...patch });

test("chăm được ngay ngày đặt trứng", () => {
  const state = inc.incubationState(egg(), "2026-12-10");
  assert.equal(state.status, "incubating");
  assert.equal(inc.careBlocker(state), null);
});

test("mỗi ngày chỉ chăm một lần", () => {
  const state = inc.incubationState(egg({ cared: 1, lastCareDay: "2026-12-10" }), "2026-12-10");
  assert.equal(state.caredToday, true);
  assert.match(inc.careBlocker(state), /đã chăm sóc/);
});

test("bỏ lỡ một ngày vẫn còn, bỏ hai ngày liền thì trứng hỏng", () => {
  const cared = egg({ cared: 1, lastCareDay: "2026-12-10" });
  assert.equal(inc.incubationState(cared, "2026-12-12").status, "incubating");
  assert.equal(inc.incubationState(cared, "2026-12-12").lastSafeDay, "2026-12-12");
  assert.equal(inc.incubationState(cared, "2026-12-13").status, "dead");
  // Chưa chăm lần nào thì tính từ ngày đặt trứng
  assert.equal(inc.incubationState(egg(), "2026-12-13").status, "dead");
});

test("chăm đủ số ngày thì sẵn sàng nở và không còn hỏng", () => {
  const done = egg({ cared: inc.EGG_TIERS.common.days, lastCareDay: "2026-12-12" });
  assert.equal(inc.incubationState(done, "2026-12-30").status, "ready");
});

test("trứng hiếm hơn cần chăm lâu hơn và tốn hơn", () => {
  const { common, rare, legendary } = inc.EGG_TIERS;
  assert.ok(common.days < rare.days && rare.days < legendary.days);
  assert.ok(common.careCost < rare.careCost && rare.careCost < legendary.careCost);
  assert.ok(common.price < rare.price && rare.price < legendary.price);
});

test("nở: loài mới, thêm sao cho loài đã có, hoặc quy đổi khi đã đủ sao", () => {
  const species = ["huyet-doi", "thanh-giap"];
  const first = () => 0;
  assert.deepEqual(inc.rollHatch("rare", species, new Map(), 10, first), {
    species: "huyet-doi",
    kind: "new",
    level: 5,
    stars: 2,
  });
  const owned = new Map([["huyet-doi", { stars: 9 }]]);
  assert.deepEqual(inc.rollHatch("legendary", species, owned, 10, first), { species: "huyet-doi", kind: "stars", addStars: 1 });
  const maxed = new Map([["huyet-doi", { stars: 10 }]]);
  assert.equal(inc.rollHatch("common", species, maxed, 10, first).kind, "coin");
});

test("máy ấp có độ bền giới hạn", () => {
  assert.equal(inc.INCUBATOR.uses, 3);
});
