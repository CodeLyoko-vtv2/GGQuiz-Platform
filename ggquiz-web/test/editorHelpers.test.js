// Khóa hành vi các hàm thuần tách khỏi StudySetEditor.jsx và TranslateModal.jsx
// (kết quả mong đợi lấy từ chính mã cũ trước khi tách).
import test from "node:test";
import assert from "node:assert/strict";
import { withDefinition, hasCardContent } from "../src/domain/cardEditing.js";
import { normalizeSuggestions } from "../src/domain/suggestionPayload.js";
import { isSupportedImage, normalizeTranslateSuggestions, toWebUrl, googleTranslatePageUrl } from "../src/domain/translateInput.js";

test("withDefinition: mở rộng danh sách tới cột cần sửa, giữ các ô khác", () => {
  assert.deepEqual(withDefinition(["a"], 2, "z"), ["a", "", "z"]);
  assert.deepEqual(withDefinition(["a", "b", "c"], 1, "Q"), ["a", "Q", "c"]);
  assert.deepEqual(withDefinition([], 0, "x"), ["x"]);
});

test("hasCardContent: chữ hoặc ảnh ở bất kỳ ô nào đều tính, khoảng trắng thì không", () => {
  const empty = { term: " ", definitions: ["", " "], definitionImages: [], termImage: null };
  assert.equal(hasCardContent(empty), false);
  assert.equal(hasCardContent({ ...empty, definitionImages: ["", "img"] }), true);
  assert.equal(hasCardContent({ ...empty, termImage: "t" }), true);
  assert.equal(hasCardContent({ ...empty, term: "x" }), true);
});

test("normalizeSuggestions: nhiều dạng phản hồi, tối đa 3 gợi ý", () => {
  assert.deepEqual(normalizeSuggestions(null), []);
  assert.deepEqual(normalizeSuggestions(["a ", " b", "", "c", "d"]), ["a", "b", "c"]);
  assert.deepEqual(normalizeSuggestions({ suggestions: [{ text: "t" }, { word: "w" }] }), ["t", "w"]);
  assert.deepEqual(normalizeSuggestions({ data: ["x"] }), ["x"]);
  assert.deepEqual(normalizeSuggestions('["p","q"]'), ["p", "q"]);
  assert.deepEqual(normalizeSuggestions("một, hai\nba\nbốn"), ["một", "hai", "ba"]);
  assert.deepEqual(normalizeSuggestions({ foo: 1 }), []);
});

test("normalizeTranslateSuggestions: chuỗi hoặc { text, translation }, tối đa 6", () => {
  assert.deepEqual(normalizeTranslateSuggestions([{ text: "t", translation: "T" }, { word: "w", meaning: "M" }, {}, null]), [
    { text: "t", translation: "T" },
    { text: "w", translation: "M" },
  ]);
  assert.deepEqual(normalizeTranslateSuggestions(["a "]), [{ text: "a", translation: "" }]);
  assert.equal(normalizeTranslateSuggestions({ suggestions: Array.from({ length: 8 }, (_, i) => `s${i}`) }).length, 6);
  assert.deepEqual(normalizeTranslateSuggestions("x"), []);
});

test("toWebUrl: tự thêm https, chỉ nhận http(s) có tên miền, không nhận tài khoản trong địa chỉ", () => {
  assert.equal(toWebUrl("example.com"), "https://example.com/");
  assert.equal(toWebUrl("https://a.b/c?d=1"), "https://a.b/c?d=1");
  assert.equal(toWebUrl("www.vku.udn.vn/trang"), "https://www.vku.udn.vn/trang");
  for (const bad of ["http://localhost", "ftp://x.com", "a b.com", "https://u:p@x.com", "", null]) assert.equal(toWebUrl(bad), "", String(bad));
});

test("googleTranslatePageUrl: đổi mã zh và he theo Google Dịch", () => {
  assert.equal(
    googleTranslatePageUrl("https://a.com/x?y=1", "zh", "he"),
    "https://translate.google.com/translate?sl=zh-CN&tl=iw&hl=vi&u=https%3A%2F%2Fa.com%2Fx%3Fy%3D1"
  );
  assert.equal(googleTranslatePageUrl("https://a.com", "en", "vi"), "https://translate.google.com/translate?sl=en&tl=vi&hl=vi&u=https%3A%2F%2Fa.com");
});

test("isSupportedImage: theo loại MIME, không có thì theo đuôi tệp", () => {
  assert.equal(isSupportedImage({ type: "image/PNG" }), true);
  assert.equal(isSupportedImage({ type: "image/jpg" }), true);
  assert.equal(isSupportedImage({ type: "", name: "a.JPG" }), true);
  assert.equal(isSupportedImage({ type: "image/gif" }), false);
  assert.equal(isSupportedImage({ type: "", name: "a.bmp" }), false);
  assert.equal(isSupportedImage(null), false);
});
