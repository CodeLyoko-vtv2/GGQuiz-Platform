const test = require("node:test");
const assert = require("node:assert/strict");
const stages = require("../domain/stageCompletion");
const roles = require("../domain/roles");
const bookTypes = require("../domain/bookTypes");
const { mergeTop } = require("../domain/adminStats");

const item = (id, itemType, extra = {}) => ({ id, itemType, refId: 100 + id, variant: "", pageFrom: null, pageTo: null, ...extra });

test("khóa tuần tự: chặng đầu mở, chặng sau chỉ mở khi mọi chặng trước đã xong", () => {
  const items = [item(1, "STUDY_SET"), item(2, "EXAM"), item(3, "TEXTBOOK")];
  let states = stages.stageStates(items, new Set());
  assert.deepEqual([...states.values()].map((s) => s.locked), [false, true, true]);

  states = stages.stageStates(items, new Set([1]));
  assert.deepEqual([...states.values()].map((s) => s.locked), [false, false, true]);

  // Chặng đã xong luôn mở, kể cả khi chủ balo xếp nó ra sau một chặng chưa xong
  states = stages.stageStates(items, new Set([3]));
  assert.deepEqual([...states.values()].map((s) => [s.completed, s.locked]), [[false, false], [false, true], [true, false]]);
  assert.equal(stages.nextOpenStage(items, new Set([1])), 2);
  assert.equal(stages.nextOpenStage(items, new Set([1, 2, 3])), null);
});

test("bộ thẻ: chỉ đạt khi đã học hết 100%", () => {
  assert.equal(stages.meetsRequirement(item(1, "STUDY_SET"), { setCompleted: false }), false);
  assert.equal(stages.meetsRequirement(item(1, "STUDY_SET"), { setCompleted: true }), true);
});

test("bí kíp: thi thử từ 8.0 trở lên", () => {
  const exam = item(1, "EXAM");
  assert.equal(stages.meetsRequirement(exam, { bestScore: 7.99 }), false);
  assert.equal(stages.meetsRequirement(exam, { bestScore: 8 }), true);
  assert.equal(stages.meetsRequirement(exam, {}), false);
});

test("trò chơi: phải thắng đúng trò của chặng, đủ lâu và có câu đúng", () => {
  const stage = item(1, "SET_GAME", { variant: "wind-blade" });
  const win = { gameId: "wind-blade", won: true, durationMs: 60000, correct: 12 };
  assert.equal(stages.meetsRequirement(stage, { game: win }), true);
  assert.equal(stages.meetsRequirement(stage, { game: { ...win, won: false } }), false);
  assert.equal(stages.meetsRequirement(stage, { game: { ...win, gameId: "magic-duel" } }), false);
  assert.equal(stages.meetsRequirement(stage, { game: { ...win, durationMs: 3000 } }), false);
  assert.equal(stages.meetsRequirement(stage, { game: { ...win, correct: 0 } }), false);
  assert.equal(stages.meetsRequirement(stage, { game: null }), false);
  // Chặng "flashcards" cũ là tay bài: tính như học hết bộ thẻ
  const old = item(2, "SET_GAME", { variant: "flashcards" });
  assert.equal(stages.meetsRequirement(old, { setCompleted: true }), true);
});

test("đọc kết quả trận từ trình duyệt: chỉ won === true mới là thắng", () => {
  assert.equal(stages.readGameClaim(null), null);
  assert.equal(stages.readGameClaim({ gameId: "x", won: "true" }).won, false);
  assert.deepEqual(stages.readGameClaim({ gameId: "bang-bang", won: true, durationMs: "25000", correct: 3.7, total: -2 }), {
    gameId: "bang-bang",
    won: true,
    durationMs: 25000,
    correct: 3,
    total: 0,
  });
});

test("sách: tới trang đích và lật qua ít nhất nửa phạm vi", () => {
  const range = item(1, "TEXTBOOK", { pageFrom: 10, pageTo: 19 });
  const pages = (list) => ({ totalPages: 100, pages: list });
  assert.equal(stages.meetsRequirement(range, pages([19])), false, "nhảy thẳng tới cuối không đủ");
  assert.equal(stages.meetsRequirement(range, pages([10, 11, 12, 13, 19])), true);
  assert.equal(stages.meetsRequirement(range, pages([10, 11, 12, 13, 14])), false, "chưa tới trang đích");
  // Cả cuốn: đích là trang cuối; sách đã đọc hết thì luôn đạt
  const whole = item(2, "TEXTBOOK");
  assert.equal(stages.meetsRequirement(whole, { totalPages: 4, pages: [1, 4] }), true);
  assert.equal(stages.meetsRequirement(whole, { totalPages: 0, pages: [1, 2] }), false);
  assert.equal(stages.meetsRequirement(whole, { bookCompleted: true }), true);
});

test("khóa thưởng chặng theo học liệu, không theo balo", () => {
  assert.equal(stages.stageRewardKey({ itemType: "SET_GAME", refId: 5, variant: "bang-bang" }), "SET_GAME:5:bang-bang");
  assert.equal(stages.stageRewardKey({ itemType: "EXAM", refId: 9 }), "EXAM:9:");
});

test("vai trò: chỉ Quản trị viên và Người dùng; TEACHER cũ là Người dùng", () => {
  assert.equal(roles.normalizeRole("ADMIN"), "ADMIN");
  assert.equal(roles.normalizeRole("TEACHER"), "STUDENT");
  assert.equal(roles.normalizeRole("STUDENT"), "STUDENT");
  assert.equal(roles.readRole("teacher"), null);
  assert.equal(roles.readRole("user"), "STUDENT");
  assert.deepEqual(roles.roleWhere("STUDENT"), { not: "ADMIN" });
  assert.equal(roles.roleWhere("ADMIN"), "ADMIN");
  assert.equal(roles.roleWhere(""), undefined);
  assert.deepEqual(roles.STAFF_ROLES, ["ADMIN"]);
});

test("loại sách: gợi ý mới, tên cũ đổi sang tên mới, vẫn gõ được tên khác", () => {
  assert.equal(bookTypes.BOOK_TYPES.length, 6);
  assert.equal(bookTypes.readBookType("  sách   GIÁO khoa "), "Sách giáo khoa");
  assert.equal(bookTypes.readBookType("Sách học sinh"), "Sách giáo khoa");
  assert.equal(bookTypes.readBookType("Tài liệu"), "Sách tham khảo");
  assert.equal(bookTypes.readBookType("Đề cương ôn tập"), "Đề cương ôn tập");
  assert.throws(() => bookTypes.readBookType(""), /loại sách/);
  assert.throws(() => bookTypes.readBookType("x".repeat(61)), /tối đa/);
});

test("bảng Top quản trị: gộp danh sách theo ưu tiên, bỏ trùng, giới hạn", () => {
  assert.deepEqual(mergeTop([[3, 1], [1, 2, 4]], 3), [3, 1, 2]);
  assert.deepEqual(mergeTop([[], [5]], 10), [5]);
});

test("Siêu thú cơ giáp: trứng thường chỉ nở loài thường, trứng huyền thoại nở được mọi loài", () => {
  const { SPECIES, hatchPool, domainsOf } = require("../domain/companions");
  assert.deepEqual(hatchPool("common"), ["huyet-doi", "thanh-giap", "ca-map", "bo-tot"]);
  assert.ok(hatchPool("rare").includes("su-tu") && !hatchPool("rare").includes("cop-trang"));
  assert.equal(hatchPool("legendary").length, Object.keys(SPECIES).length);
  // Huyết Dơi Bá Tước chỉ nở từ trứng huyền thoại, chuyên ngữ pháp và luyện đề
  assert.ok(hatchPool("legendary").includes("ba-tuoc") && !hatchPool("rare").includes("ba-tuoc"));
  assert.deepEqual(domainsOf({ species: "ba-tuoc" }), ["grammar"]);
  assert.deepEqual(domainsOf({ species: "fusion", fusedFrom: ["huyet-doi", "ba-tuoc"] }), ["language", "grammar"]);
  assert.deepEqual(domainsOf({ species: "fusion", fusedFrom: ["cop-trang", "su-tu"] }), ["literature", "math"]);
});

test("Siêu thú cơ giáp: chuyên môn nào cũng có tình huống luyện hội thoại", () => {
  const { DOMAINS, SPECIES } = require("../domain/companions");
  const { TRACKS, tracksFor } = require("../domain/roleplay/catalog");
  for (const id of Object.keys(DOMAINS)) assert.ok(TRACKS[id]?.scenarios.length >= 5, id);
  for (const species of Object.keys(SPECIES)) {
    assert.equal(tracksFor({ species, level: 1, stars: 1 }).length, SPECIES[species].domains.length, species);
  }
});

test("Huyết Dơi Bá Tước: có giọng điệu riêng và lời dặn AI đúng chuyên môn", () => {
  const { personaPrompt } = require("../domain/companions");
  const { personaOf, tracksFor } = require("../domain/roleplay/catalog");
  assert.match(personaOf("ba-tuoc"), /bá tước/);
  const prompt = personaPrompt({ species: "ba-tuoc", level: 1, stars: 1 });
  assert.match(prompt, /Huyết Dơi Bá Tước/);
  assert.match(prompt, /Ngữ pháp chuyên sâu và luyện đề/);
  const [track] = tracksFor({ species: "ba-tuoc", level: 1, stars: 1 });
  assert.equal(track.id, "grammar");
  assert.ok(track.scenarios.some((item) => item.id === "exam-review" && item.locked));
});
