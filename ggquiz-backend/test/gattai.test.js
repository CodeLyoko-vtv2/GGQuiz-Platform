const { test } = require("node:test");
const assert = require("node:assert/strict");
const gattai = require("../domain/gattai");
const companions = require("../domain/companions");
const energy = require("../domain/companionEnergy");

test("Gattai cần đúng 5 Siêu thú khác nhau, theo 5 vị trí", () => {
  assert.deepEqual(gattai.readSlots({ head: 1, rightArm: 2, leftArm: 3, rightLeg: 4, leftLeg: 5 }).slots, {
    head: 1,
    rightArm: 2,
    leftArm: 3,
    rightLeg: 4,
    leftLeg: 5,
  });
  assert.deepEqual(gattai.readSlots([9, 8, 7, 6, 5]).slots.head, 9);
  assert.match(gattai.readSlots([1, 2, 3, 4]).error, /Chân trái/);
  assert.match(gattai.readSlots([1, 2, 3, 4, 4]).error, /một vị trí/);
  assert.match(gattai.readSlots({ head: "x" }).error, /Đầu/);
  assert.ok(gattai.readSlots(null).error);
});

test("Tên hợp thể ghép từ đầu tiên của từng thành phần và không lặp chữ", () => {
  assert.equal(
    gattai.gattaiName(["Sư Tử Cuồng Nộ", "Cá Mập Biển Sâu", "Đại Bàng Kiêu Hãnh", "Bò Tót Dũng Mãnh", "Hào Hoa Cọp Trắng"]),
    "Hợp Thể: Sư Cá Đại Bò Hào"
  );
  assert.equal(
    gattai.gattaiName(["Huyết Dơi Hầu Cận", "Huyết Dơi Bá Tước", "Thánh Giáp Trùng", "Sư Tử Cuồng Nộ", "Cá Mập Biển Sâu"]),
    "Hợp Thể: Huyết Dơi Thánh Sư Cá"
  );
  // So không phân biệt hoa thường
  assert.equal(gattai.gattaiName(["Rồng Lửa", "rồng Băng"]), "Hợp Thể: Rồng Băng");
});

test("companionName của Gattai dùng loài theo thứ tự vị trí", () => {
  const fused = {
    species: "fusion",
    gattaiSlots: { head: 1, rightArm: 2, leftArm: 3, rightLeg: 4, leftLeg: 5 },
    fusedFrom: ["su-tu", "ca-map", "dai-bang", "bo-tot", "cop-trang"],
    stars: 1,
    bonusDaily: 0,
  };
  assert.equal(companions.companionName(fused), "Hợp Thể: Sư Cá Đại Bò Hào");
  assert.equal(companions.companionName({ species: "fusion", fusedFrom: ["su-tu"] }), companions.FUSION_NAME);
  assert.deepEqual(companions.domainsOf(fused), ["math", "science", "social", "business", "literature"]);
});

test("Chỉ số Gattai: cấp và sao cao nhất, dung lượng cộng dồn nhân cộng hưởng", () => {
  const parts = [1, 2, 3, 4, 5].map((stars, index) => ({ stars, level: index * 10 + 1, bonusDaily: 0 }));
  const stats = companions.fusionStats(parts);
  assert.equal(stats.level, 41);
  assert.equal(stats.stars, 5);
  const sum = parts.reduce((total, part) => total + companions.dailyLimit(part), 0);
  assert.equal(companions.dailyLimit({ stars: stats.stars, bonusDaily: stats.bonusDaily }), Math.round(sum * gattai.RESONANCE.capacity));
});

test("Cộng hưởng tăng thưởng học tập", () => {
  assert.deepEqual(gattai.resonate({ xp: 25, coin: 10 }), { xp: 30, coin: 15 });
});

test("Năng lượng hồi theo thời gian và không vượt dung lượng", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  const step = energy.regenMs();
  assert.equal(energy.currentEnergy({ energy: null }, 30, now), 30);
  const state = { energy: 0, energyAt: new Date(now.getTime() - step * 2.5) };
  assert.equal(Math.floor(energy.currentEnergy(state, 30, now)), 2);
  assert.equal(energy.currentEnergy({ energy: 29, energyAt: new Date(0) }, 30, now), 30);
  // Gattai hồi nhanh gấp đôi
  assert.equal(Math.floor(energy.currentEnergy(state, 30, now, 2)), 5);
});

test("Hết năng lượng thì không tiêu được, ảnh chụp báo lúc tỉnh dậy", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  assert.equal(energy.spendEnergy({ energy: 0.5, energyAt: now }, 30, now), null);
  const spent = energy.spendEnergy({ energy: null }, 30, now);
  assert.equal(spent.energy, 29);
  const snap = energy.energySnapshot({ energy: 0.5, energyAt: now }, 30, now);
  assert.equal(snap.current, 0);
  assert.equal(snap.nextInMs, Math.ceil(0.5 * energy.regenMs()));
  assert.equal(energy.energySnapshot({ energy: null }, 30, now).fullInMs, 0);
  assert.ok(energy.dailyCap(30) > 30);
});
