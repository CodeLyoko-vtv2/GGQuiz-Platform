import { test } from "node:test";
import assert from "node:assert/strict";
import {
  IMAGE_STYLES,
  aiImageUrl,
  aiPrompt,
  autoQueryOf,
  interleave,
  pickFresh,
  readImageLink,
  readStyle,
  sourcesFor,
} from "../src/domain/imageSearch.js";

test("mỗi kiểu ảnh có nguồn, Biểu tượng chỉ lấy từ Iconify", () => {
  for (const style of IMAGE_STYLES) assert.ok(sourcesFor(style).length > 0, style);
  assert.ok(sourcesFor("icon").every((source) => source.provider === "iconify"));
  assert.ok(sourcesFor("photo").every((source) => source.provider !== "iconify"));
  assert.deepEqual(sourcesFor("lạ"), sourcesFor("all"));
  assert.equal(readStyle("photo"), "photo");
  assert.equal(readStyle("vector"), "all");
});

test("interleave trộn xen kẽ các nguồn và bỏ ảnh trùng", () => {
  const a = [{ url: "a1" }, { url: "a2" }, { url: "same" }];
  const b = [{ url: "b1" }, { url: "same" }];
  assert.deepEqual(
    interleave([a, b], 10).map((item) => item.url),
    ["a1", "b1", "a2", "same"]
  );
  assert.equal(interleave([a, b], 2).length, 2);
  assert.deepEqual(interleave([null, []]), []);
});

test("readImageLink phân biệt link ảnh, link trang và link sai", () => {
  assert.deepEqual(readImageLink("https://i.pinimg.com/736x/ab/cd/ef.jpg"), { kind: "image", url: "https://i.pinimg.com/736x/ab/cd/ef.jpg" });
  assert.equal(readImageLink("https://www.pinterest.com/pin/12345/").kind, "page");
  assert.equal(readImageLink("https://pin.it/abc").kind, "page");
  assert.equal(readImageLink("http://example.com/cat.png?x=1").url, "https://example.com/cat.png?x=1");
  assert.equal(readImageLink("https://example.com/blog/post").kind, "page");
  assert.equal(readImageLink("javascript:alert(1)").kind, "invalid");
  assert.equal(readImageLink("không phải link").kind, "invalid");
  assert.equal(readImageLink("data:image/png;base64,AAAA").kind, "data");
});

test("aiImageUrl dựng địa chỉ ổn định theo seed và cấm chữ trong ảnh", () => {
  const url = aiImageUrl("quả táo đỏ", { style: "icon", seed: 7 });
  assert.match(url, /^https:\/\/image\.pollinations\.ai\/prompt\//);
  assert.match(url, /seed=7/);
  assert.equal(url, aiImageUrl("quả táo đỏ", { style: "icon", seed: 7 }));
  assert.notEqual(url, aiImageUrl("quả táo đỏ", { style: "icon", seed: 8 }));
  assert.match(aiPrompt("apple", "photo"), /realistic photograph.*no text/);
});

test("autoQueryOf ưu tiên từ khóa AI, rồi thuật ngữ bỏ nhãn từ loại", () => {
  assert.equal(autoQueryOf({ term: "táo", imageQuery: "red apple fruit" }), "red apple fruit");
  assert.equal(autoQueryOf({ term: "(n) apple" }), "apple");
  assert.equal(autoQueryOf({ term: "run (v)" }), "run");
  assert.equal(autoQueryOf({ term: "big / large" }), "big");
  assert.equal(autoQueryOf({}), "");
});

test("pickFresh không dùng lại ảnh của thẻ khác", () => {
  const used = new Set(["x"]);
  const list = [{ url: "x" }, { url: "y" }, { url: "z" }];
  assert.equal(pickFresh(list, used), "y");
  assert.equal(pickFresh(list, used), "z");
  assert.equal(pickFresh(list, used), "");
});
