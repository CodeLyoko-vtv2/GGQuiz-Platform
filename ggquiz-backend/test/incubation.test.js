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

test("ngày có học được đóng băng: không tính là bỏ bê", () => {
  const cared = egg({ cared: 1, lastCareDay: "2026-12-10" });
  // Bỏ 11 và 12 nhưng ngày 12 có học: chỉ bỏ bê một ngày nên trứng còn sống
  const state = inc.incubationState(cared, "2026-12-13", new Set(["2026-12-12"]));
  assert.equal(state.status, "incubating");
  assert.deepEqual(state.missedDays, ["2026-12-11"]);
  assert.equal(state.lastSafeDay, "2026-12-13");
  // Hôm nay đã học thì hạn chót lùi thêm một ngày
  const studiedToday = inc.incubationState(cared, "2026-12-12", new Set(["2026-12-12"]));
  assert.equal(studiedToday.frozenToday, true);
  assert.equal(studiedToday.lastSafeDay, "2026-12-13");
});

test("không có ngày đóng băng thì hạn chót giữ như cũ", () => {
  const cared = egg({ cared: 1, lastCareDay: "2026-12-10" });
  assert.equal(inc.incubationState(cared, "2026-12-10").lastSafeDay, "2026-12-12");
  assert.equal(inc.incubationState(cared, "2026-12-11").lastSafeDay, "2026-12-12");
});

test("bùa cứu trứng sắp hỏng, tối đa một lá mỗi tuần", () => {
  // Bỏ 14 và 15 (thứ Hai, thứ Ba): cần đúng một lá, dùng cho ngày gần nhất
  assert.deepEqual(inc.charmRescue(["2026-12-14", "2026-12-15"], 2), ["2026-12-15"]);
  // Chưa tới mức hỏng thì không dùng lá nào
  assert.deepEqual(inc.charmRescue(["2026-12-14"], 2), []);
  // Không có bùa, hoặc tuần này đã dùng rồi: không cứu được
  assert.equal(inc.charmRescue(["2026-12-14", "2026-12-15"], 0), null);
  assert.equal(inc.charmRescue(["2026-12-14", "2026-12-15"], 3, ["2026-12-16"]), null);
  // Bỏ bê vắt qua hai tuần (CN 13, T2 14, T3 15): cần hai lá ở hai tuần khác nhau
  assert.deepEqual(inc.charmRescue(["2026-12-13", "2026-12-14", "2026-12-15"], 2), ["2026-12-13", "2026-12-15"]);
  assert.equal(inc.charmUsedThisWeek(["2026-12-15"], "2026-12-20"), true);
  assert.equal(inc.charmUsedThisWeek(["2026-12-15"], "2026-12-21"), false);
});

test("trứng hỏng hoàn 20% GGCoin đã chăm", () => {
  assert.equal(inc.spoilRefund(150), 30);
  assert.equal(inc.spoilRefund(0), 0);
  assert.equal(inc.SPOIL_REFUND_RATE, 0.2);
});
