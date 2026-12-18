import { test } from "node:test";
import assert from "node:assert/strict";
import { editorError, fromAiDraft, fromStudySet, newDraft, toPayload, withCard, withCardText, withoutCard } from "../src/domain/deckEditor.ts";

let n = 0;
const key = () => `k${n++}`;

test("deckEditor: bản nháp mới riêng tư, một cột định nghĩa, hai dòng trống", () => {
  const draft = newDraft(key);
  assert.equal(draft.visibility, "private");
  assert.deepEqual(draft.targetLanguages, ["vi"]);
  assert.equal(draft.cards.length, 2);
  assert.deepEqual(editorError(draft), { kind: "title" });
});

test("deckEditor: kiểm tra tiêu đề, thiếu thẻ, thẻ điền dở; dòng trống bị bỏ qua", () => {
  let draft = { ...newDraft(key), title: "  Từ vựng  " };
  assert.deepEqual(editorError(draft), { kind: "noCards" });
  draft = withCardText(draft, draft.cards[0].key, { term: "cat" });
  assert.deepEqual(editorError(draft), { kind: "missingDefinition", row: 1, term: "cat" });
  draft = withCardText(draft, draft.cards[0].key, { definition: { index: 0, value: "mèo" } });
  assert.equal(editorError(draft), null);
  draft = withCardText(withCard(draft, key()), draft.cards[1].key, { definition: { index: 0, value: "chó" } });
  assert.deepEqual(editorError(draft), { kind: "missingDefinition", row: 2, term: "" });
});

test("deckEditor: payload cắt khoảng trắng, bỏ dòng trống, đặt definition = definitions[0]", () => {
  let draft = { ...newDraft(key), title: " Bài 1 ", description: " mô tả ", sourceLanguage: "en" };
  draft = withCardText(withCardText(draft, draft.cards[0].key, { term: " cat " }), draft.cards[0].key, { definition: { index: 0, value: " mèo " } });
  const payload = toPayload(draft);
  assert.equal(payload.title, "Bài 1");
  assert.equal(payload.description, "mô tả");
  assert.equal(payload.sourceLanguage, "en");
  assert.equal(payload.cards.length, 1);
  assert.deepEqual(payload.cards[0], { term: "cat", definition: "mèo", definitions: ["mèo"] });
});

test("deckEditor: sửa bộ thẻ giữ id, ảnh và số cột định nghĩa", () => {
  const draft = fromStudySet(
    {
      title: "Hai ngôn ngữ", visibility: "public", sourceLanguage: "en", targetLanguages: ["vi", "ja"],
      cards: [{ id: 7, term: "cat", definition: "mèo", definitions: ["mèo", "猫"], termImage: "/uploads/cards/a.png", definitionImages: ["/uploads/cards/b.png", ""] }],
    },
    key,
  );
  assert.equal(draft.visibility, "public");
  assert.deepEqual(draft.cards[0].definitions, ["mèo", "猫"]);
  assert.equal(editorError(draft), null);
  const payload = toPayload(draft);
  assert.equal(payload.cards[0].id, 7);
  assert.equal(payload.cards[0].termImage, "/uploads/cards/a.png");
  assert.deepEqual(payload.cards[0].definitionImages, ["/uploads/cards/b.png", ""]);
  assert.equal(payload.cards[0].image, "/uploads/cards/b.png");
  // thẻ thêm mới có đủ ô cho mọi cột
  assert.equal(withCard(draft, key()).cards[1].definitions.length, 2);
});

test("deckEditor: bộ thẻ cũ chưa khai báo ngôn ngữ vẫn mở được; quyền lạ về riêng tư", () => {
  const draft = fromStudySet({ title: "Cũ", visibility: "weird", cards: [{ id: 1, term: "a", definition: "b" }] }, key);
  assert.deepEqual(draft.targetLanguages, [""]);
  assert.equal(draft.visibility, "private");
  assert.deepEqual(draft.cards[0].definitions, ["b"]);
  assert.deepEqual(toPayload(draft).targetLanguages, []);
});

test("deckEditor: bản nháp AI được cắt gọn, mặc định riêng tư, đủ ô cho mỗi cột", () => {
  const draft = fromAiDraft(
    { title: " Trái cây ", targetLanguages: ["vi", "ja"], sourceLanguage: "en", cards: [{ term: "apple", definitions: ["táo", "りんご"] }, { term: "pear", definition: "lê" }] },
    key,
  );
  assert.equal(draft.visibility, "private");
  assert.equal(draft.title, "Trái cây");
  assert.deepEqual(draft.cards[1].definitions, ["lê", ""]);
  assert.deepEqual(editorError(draft), { kind: "missingDefinition", row: 2, term: "pear" });
});

test("deckEditor: xóa dòng theo khóa", () => {
  const draft = newDraft(key);
  assert.equal(withoutCard(draft, draft.cards[0].key).cards.length, 1);
});
