// Mã, ngưỡng, độ hiếm của thành tựu trên mobile phải bằng backend domain/achievements.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { ALL_ACHIEVEMENTS, RARITIES, doneCount, rowsOf, BADGES } from "../src/domain/achievements.ts";

const backend = createRequire(import.meta.url)("../../ggquiz-backend/domain/achievements.js");

test("achievements: danh sách mobile khớp backend (mã, ngưỡng, độ hiếm)", () => {
  const mobile = ALL_ACHIEVEMENTS.map(({ key, goal, rarity }) => ({ key, goal, rarity })).sort((a, b) => a.key.localeCompare(b.key));
  const server = backend.ACHIEVEMENTS.map(({ key, goal, rarity }: { key: string; goal: number; rarity: string }) => ({ key, goal, rarity })).sort((a: { key: string }, b: { key: string }) => a.key.localeCompare(b.key));
  assert.deepEqual(mobile, server);
});

test("achievements: XP theo độ hiếm khớp backend", () => {
  for (const [rarity, { xp }] of Object.entries(RARITIES)) assert.equal(xp, backend.RARITY_XP[rarity], rarity);
});

test("achievements: rowsOf ghép dữ liệu thật, giới hạn tiến độ, bỏ mã lạ", () => {
  const rows = rowsOf(BADGES, {
    unlocked: [{ key: "badge:first-deck", unlockedAt: "2026-01-01T00:00:00.000Z", xp: 20, coin: 8 }, { key: "badge:cu", unlockedAt: "x", xp: 0, coin: 0 }],
    progress: { "badge:dawn-keeper": 4, "badge:collector": 99, "badge:scholar": -3 },
  });
  assert.equal(rows.length, BADGES.length);
  assert.equal(rows.find((r) => r.item.key === "badge:first-deck")?.done, true);
  assert.equal(rows.find((r) => r.item.key === "badge:dawn-keeper")?.progress, 4);
  assert.equal(rows.find((r) => r.item.key === "badge:dawn-keeper")?.done, false);
  assert.equal(rows.find((r) => r.item.key === "badge:collector")?.progress, 3);
  assert.equal(rows.find((r) => r.item.key === "badge:scholar")?.progress, 0);
  assert.equal(doneCount(rows), 2);
});
