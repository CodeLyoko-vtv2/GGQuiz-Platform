import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanUtterance,
  closeness,
  naturalKey,
  naturalScore,
  phoneticWord,
} from "../src/domain/naturalSpeech.js";
import { findTarget, matchScore, nearMiss, scanSegment } from "../src/domain/bangbang/speechMatch.js";

test("naturalKey bỏ tiếng đệm, cụm mở đầu, mạo từ và mở rộng viết tắt", () => {
  assert.equal(naturalKey("Ừm, the answer is an Apple!"), "apple");
  assert.equal(naturalKey("I think it's a dog"), "dog");
  assert.equal(naturalKey("don't"), naturalKey("do not"));
  assert.equal(naturalKey("2 cats"), "two cats");
  assert.equal(naturalKey("Đáp án là quả táo"), "quả táo");
});

test("phoneticWord gộp các âm người Việt hay nói lẫn", () => {
  assert.equal(phoneticWord("three"), phoneticWord("tree"));
  assert.equal(phoneticWord("ship"), phoneticWord("sheep"));
  assert.equal(phoneticWord("cats"), phoneticWord("cat"));
  assert.equal(phoneticWord("knife"), phoneticWord("nife"));
  assert.equal(phoneticWord("bus"), "bus");
});

test("naturalScore nhận câu nói đời thường chứa đáp án", () => {
  assert.equal(naturalScore("I think it's an apple", "apple"), 1);
  assert.equal(naturalScore("uh apple", "an apple"), 1);
  assert.ok(naturalScore("tree", "three") > 0.8);
  assert.ok(naturalScore("elephants", "elephant") > 0.8);
  assert.ok(naturalScore("beautiful", "beatiful") > 0.8);
});

test("naturalScore không nhận từ khác hẳn", () => {
  assert.equal(naturalScore("banana", "apple"), 0);
  assert.equal(naturalScore("cat", "car"), 0);
  assert.equal(naturalScore("", "apple"), 0);
});

test("cleanUtterance bỏ tiếng đệm và từ lặp do ngập ngừng nhưng giữ dấu câu", () => {
  assert.equal(cleanUtterance("ừm tôi tôi muốn học, ờ, tiếng Anh"), "tôi muốn học, tiếng Anh");
  assert.equal(cleanUtterance("  uh Hello there!  "), "Hello there!");
});

test("closeness cho điểm thô để báo gần đúng", () => {
  assert.ok(closeness("elefan", "elephant") >= 0.55);
  assert.ok(closeness("xyz", "elephant") < 0.55);
});

test("matchScore: chữ viết liền vẫn so theo mặt chữ", () => {
  assert.equal(matchScore("りんごです", "りんご"), 1);
  assert.equal(matchScore("ばなな", "りんご"), 0);
});

test("matchScore chấp nhận từng nghĩa ngăn bởi dấu phẩy", () => {
  assert.equal(matchScore("big", "large, big"), 1);
  assert.equal(matchScore("the answer is large", "large, big"), 1);
});

test("findTarget ưu tiên khớp chính xác hơn khớp ngữ âm", () => {
  const candidates = [
    { id: 1, texts: ["ship"], urgency: 900 },
    { id: 2, texts: ["sheep"], urgency: 100 },
  ];
  assert.equal(findTarget(["sheep"], candidates).id, 2);
  assert.equal(findTarget(["ship"], candidates).id, 1);
});

test("nearMiss tìm mục tiêu gần trúng để động viên", () => {
  const candidates = [{ id: 7, texts: ["elephant"] }];
  assert.equal(nearMiss(["elefan"], candidates)?.candidate.id, 7);
  assert.equal(nearMiss(["table"], candidates), null);
});

test("scanSegment bắn hai đáp án nói liền một hơi", () => {
  const alive = new Set(["apple", "dog"]);
  const fired = [];
  const used = scanSegment(["ừm apple and dog"], 0, (heads) => {
    const target = findTarget(heads, [...alive].map((text, index) => ({ id: text, texts: [text], urgency: index })));
    if (!target) return false;
    alive.delete(target.id);
    fired.push(target.id);
    return true;
  });
  assert.deepEqual(fired, ["apple", "dog"]);
  assert.ok(used >= 4);
});
