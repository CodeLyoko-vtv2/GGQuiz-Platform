import { test } from "node:test";
import assert from "node:assert/strict";
import { MECHA_SPECIES, SLOTS, composeFusion, isMecha } from "../src/domain/mechaFusion.js";

test("Hợp thể cơ giáp: chỉ có dơi thì không có rig", () => {
  assert.equal(composeFusion(["huyet-doi"]), null);
  assert.equal(composeFusion([]), null);
  assert.equal(isMecha("huyet-doi"), false);
});

test("Hợp thể cơ giáp: loài hạng cao làm thân, loài khác lắp bộ phận đặc trưng", () => {
  const fused = composeFusion(["huyet-doi", "thanh-giap", "su-tu"]);
  assert.equal(fused.core, "su-tu");
  assert.equal(fused.slots.horn, "thanh-giap");
  assert.equal(fused.slots.head, "su-tu");
  assert.deepEqual(Object.keys(fused.slots).sort(), [...SLOTS].sort());
});

test("Hợp thể cơ giáp: trùng khe đặc trưng thì lắp vào khe trống, loài nào cũng góp một bộ phận", () => {
  // Đại bàng và sư tử cùng muốn khe cánh; sư tử hạng cao hơn làm thân nên đại bàng lấy cánh
  const parts = ["dai-bang", "su-tu", "cop-trang", "ca-map", "bo-tot"];
  const fused = composeFusion(parts);
  assert.equal(fused.core, "cop-trang");
  const donors = new Set(Object.values(fused.slots));
  for (const species of parts) assert.ok(donors.has(species), species);
  assert.equal(fused.slots.wings, "su-tu");
  assert.equal(fused.slots.head, "cop-trang");
  assert.equal(fused.slots.thorax, "cop-trang");
});

test("Hợp thể cơ giáp: thứ tự đưa vào không đổi kết quả", () => {
  assert.deepEqual(composeFusion(["ca-map", "thanh-giap"]), composeFusion(["thanh-giap", "ca-map"]));
});

test("Hợp thể cơ giáp: Huyết Dơi Bá Tước hạng cao nhất nên luôn làm thân", () => {
  const fused = composeFusion(["su-tu", "ba-tuoc", "huyet-doi"]);
  assert.equal(fused.core, "ba-tuoc");
  assert.equal(fused.slots.head, "ba-tuoc");
  // Sư tử muốn khe cánh nhưng thân đã có cánh của bá tước: lắp vào khe trống đầu tiên
  assert.equal(fused.slots.wings, "su-tu");
  assert.ok(Object.values(MECHA_SPECIES).every((info) => SLOTS.includes(info.signature)));
  assert.equal(isMecha("ba-tuoc"), true);
});

test("Bản vẽ cơ giáp: mỗi loài có đủ đầu và mắt thấu kính, chỉ dùng lớp chất liệu đã định nghĩa", async () => {
  const { MECHA_MODELS } = await import("../src/components/companion/mecha/models.js");
  const KINDS = new Set(["armor", "accent", "metal", "plate", "gem", "trim", "vein", "panel", "shade", "stud", "bone", "membrane", "glow", "core", "spark", "lens"]);
  for (const species of Object.keys(MECHA_SPECIES)) {
    const model = MECHA_MODELS[species];
    assert.ok(model, species);
    const shapes = Object.values(model.parts).flatMap((part) => [...(part.base || []), ...(part.side || []), ...(part.center || [])]);
    for (const [kind] of shapes) assert.ok(KINDS.has(kind), `${species}: ${kind}`);
    assert.ok(model.parts.head.side.some(([kind]) => kind === "lens"), `${species} thiếu mắt thấu kính`);
    for (const slot of model.order || []) assert.ok(SLOTS.includes(slot), `${species}: ${slot}`);
  }
});
