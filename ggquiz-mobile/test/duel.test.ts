import { test } from "node:test";
import assert from "node:assert/strict";
import { createDuel } from "../../ggquiz-web/src/domain/magicDuel/engine.js";
import { HAND_SIZE, MAX_CARDS as WEB_MAX } from "../../ggquiz-web/src/domain/magicDuel/config.js";
import { MAX_CARDS, MIN_CARDS, buildWords, fieldKeys, normalizeSeat, splitKeyword } from "../src/domain/duel/words.ts";

const cards = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, term: `word${i}`, definitions: [`nghĩa ${i}`, `meaning ${i}`] }));

// bộ ngẫu nhiên có hạt giống để trận lặp lại được
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

test("duel words: người chơi cầm thuật ngữ, mọi định nghĩa là đề", () => {
  const words = buildWords(cards, 2, "term");
  assert.equal(words.length, 12);
  assert.equal(words[0].own.text, "word0");
  assert.deepEqual(words[0].prompts.map((p) => p.key), ["def:0", "def:1"]);
  assert.equal(words[0].meaning, "nghĩa 0 · meaning 0");
});

test("duel words: cầm một định nghĩa thì thuật ngữ và các định nghĩa còn lại là đề", () => {
  const words = buildWords(cards, 2, "def:1");
  assert.equal(words[0].own.text, "meaning 0");
  assert.deepEqual(words[0].prompts.map((p) => p.key), ["term", "def:0"]);
});

test("duel words: thẻ thiếu chữ bị bỏ, bộ thẻ cũ chỉ có `definition` vẫn dùng được", () => {
  const words = buildWords([{ id: 1, term: "a", definition: "b" }, { id: 2, term: "", definitions: ["x"] }, { id: 3, term: "c", definitions: [""] }], 1, "term");
  assert.deepEqual(words.map((w) => w.id), [1]);
  assert.equal(words[0].prompts[0].text, "b");
});

test("duel words: seat cũ không hợp lệ về term; hằng số khớp web", () => {
  assert.equal(normalizeSeat("def:3", 2), "term");
  assert.equal(normalizeSeat("def:1", 2), "def:1");
  assert.deepEqual(fieldKeys(2), ["term", "def:0", "def:1"]);
  assert.equal(MAX_CARDS, WEB_MAX);
  assert.ok(MIN_CARDS >= 2);
});

test("duel words: tô từ khóa là từ dài nhất không phải từ nối", () => {
  assert.deepEqual(splitKeyword("the quick brown fox"), ["the ", "quick", " brown fox"]);
  assert.deepEqual(splitKeyword("a of the"), ["a of the", "", ""]);
  assert.deepEqual(splitKeyword(""), ["", "", ""]);
});

test("duel engine + words: người chơi đánh đúng hết thì thắng, đánh sai mãi thì thua", () => {
  const words = buildWords(cards, 2, "term");
  const perfect = createDuel({ words, difficulty: "pro", lp: 4000, random: seeded(7) });
  let guard = 0;
  while (!["won", "lost"].includes(perfect.state.phase) && guard++ < 500) {
    if (perfect.state.phase === "shown") perfect.next();
    else {
      perfect.ready();
      const answer = perfect.state.hand.find((card: { uid: number; id: number }) => card.id === perfect.state.target.id);
      perfect.play(answer.uid);
    }
  }
  assert.equal(perfect.state.phase, "won");
  assert.ok(perfect.result().correct >= 1);
  assert.ok(perfect.state.hand.length <= HAND_SIZE);

  const careless = createDuel({ words, difficulty: "king", lp: 4000, random: seeded(3) });
  guard = 0;
  while (!["won", "lost"].includes(careless.state.phase) && guard++ < 500) {
    if (careless.state.phase === "shown") careless.next();
    else {
      careless.ready();
      const wrong = careless.state.hand.find((card: { id: number }) => card.id !== careless.state.target.id);
      careless.play(wrong.uid);
    }
  }
  assert.equal(careless.state.phase, "lost");
  assert.equal(careless.result().won, false);
});

test("duel engine: quá giờ đọc là sai và mất điểm gốc", () => {
  const duel = createDuel({ words: buildWords(cards, 2, "term"), difficulty: "king", lp: 4000, random: seeded(1) });
  duel.ready();
  const before = duel.state.lp;
  duel.update(duel.state.limit + 1);
  assert.ok(duel.state.lp < before);
  assert.equal(duel.drainEvents().some((e: { type: string; reason?: string }) => e.type === "miss" && e.reason === "timeout"), true);
});
