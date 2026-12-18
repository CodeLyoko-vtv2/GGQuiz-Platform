const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildFolderDraft, instruction, keywordsOf, LIMITS } = require("../domain/folderDraft");

const candidates = [
  { type: "deck", id: 12, title: "Animals A2", count: 20, mine: true },
  { type: "exam", id: 5, title: "Animals quiz", count: 10, grade: "Lớp 6" },
  { type: "book", id: 3, title: "Tiếng Anh 6", pages: 120 },
];
const newDeck = {
  title: "Pets",
  sourceLanguage: "en",
  targetLanguages: ["vi"],
  cards: [{ term: "cat", definitions: ["con mèo"] }, { term: "dog", definitions: ["con chó"] }],
};

test("Ghép học liệu có sẵn, bỏ mã bịa và chặng trùng", () => {
  const draft = buildFolderDraft(
    {
      action: "create",
      name: "Thám hiểm vương quốc động vật",
      description: "Học từ vựng động vật",
      backpack: "forest",
      stages: [
        { type: "deck", ref: "D12", note: "Làm quen" },
        { type: "deck", ref: "D12" },
        { type: "deck", ref: "D99" },
        { type: "book", ref: "B3", pageFrom: 30, pageTo: 10 },
        { type: "exam", ref: "e5" },
        { type: "game", game: "magic-duel", deck: "D12" },
      ],
    },
    { candidates, games: ["bang-bang"] }
  );
  assert.equal(draft.backpack, "forest");
  assert.deepEqual(
    draft.stages.map((stage) => stage.type),
    ["deck", "book", "exam"]
  );
  assert.deepEqual([draft.stages[1].pageFrom, draft.stages[1].pageTo], [10, 30]);
});

test("Bộ thẻ mới và trò chơi gắn vào chặng bộ thẻ mới", () => {
  const draft = buildFolderDraft(
    {
      action: "create",
      name: "Pets",
      backpack: "lạ",
      stages: [
        { type: "deck", new: newDeck },
        { type: "game", game: "bang-bang", deck: "#1" },
        { type: "book", ref: "B3", pageFrom: 500 },
      ],
    },
    { candidates, games: ["bang-bang"] }
  );
  assert.equal(draft.backpack, "classic");
  assert.equal(draft.stages[0].newDeck.cards.length, 2);
  assert.deepEqual(draft.stages[1].deck, { stage: 0 });
  // Trang vượt quá sách thì coi như cả cuốn
  assert.deepEqual([draft.stages[2].pageFrom, draft.stages[2].pageTo], [null, null]);
});

test("Giới hạn số bộ thẻ mới; không có chặng nào thì null", () => {
  const stages = Array.from({ length: LIMITS.newDecks + 2 }, () => ({ type: "deck", new: newDeck }));
  assert.equal(buildFolderDraft({ action: "create", stages }, { candidates }).stages.length, LIMITS.newDecks);
  assert.equal(buildFolderDraft({ action: "create", stages: [{ type: "deck", ref: "D1" }] }, { candidates }), null);
  assert.equal(buildFolderDraft({ action: "ask" }, { candidates }), null);
});

test("Lời dặn liệt kê ứng viên và chỉ cho trò chơi đã mở", () => {
  const text = instruction(candidates, []);
  assert.match(text, /D12 \| Bộ thẻ: Animals A2 \| 20 thẻ \| của bạn/);
  assert.match(text, /KHÔNG dùng chặng "game"/);
  assert.match(instruction([], ["magic-duel"]), /magic-duel/);
  assert.deepEqual(keywordsOf("Tạo hành trang học động vật cho mình"), ["động", "vật"]);
});
