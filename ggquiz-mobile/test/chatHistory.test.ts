import { test } from "node:test";
import assert from "node:assert/strict";
import { KEEP_TURNS, sanitizeHistory, wakeMinutes, withTurn } from "../src/domain/chatHistory.ts";

test("chatHistory: dữ liệu hỏng trả về mảng rỗng, lượt sai vai / rỗng bị bỏ", () => {
  assert.deepEqual(sanitizeHistory(null), []);
  assert.deepEqual(sanitizeHistory("x"), []);
  assert.deepEqual(
    sanitizeHistory([{ role: "user", content: "chào" }, { role: "system", content: "x" }, { role: "assistant", content: "  " }, null]),
    [{ role: "user", content: "chào" }],
  );
});

test("chatHistory: chỉ giữ KEEP_TURNS lượt cuối và withTurn thêm một cặp hỏi - đáp", () => {
  let history = sanitizeHistory([]);
  for (let i = 0; i < 20; i += 1) history = withTurn(history, `hỏi ${i}`, `đáp ${i}`);
  assert.equal(history.length, KEEP_TURNS);
  assert.deepEqual(history.at(-1), { role: "assistant", content: "đáp 19" });
  assert.deepEqual(history.at(-2), { role: "user", content: "hỏi 19" });
});

test("chatHistory: wakeMinutes làm tròn lên và tối thiểu 1 phút", () => {
  assert.equal(wakeMinutes(0), 1);
  assert.equal(wakeMinutes(NaN), 1);
  assert.equal(wakeMinutes(61_000), 2);
  assert.equal(wakeMinutes(180_000), 3);
});
