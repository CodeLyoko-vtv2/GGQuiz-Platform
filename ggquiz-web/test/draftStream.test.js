import { test } from "node:test";
import assert from "node:assert/strict";
import { latestProgress, readDraftResult, streamEvents } from "../src/domain/draftStream.js";

const line = (value) => `${JSON.stringify(value)}\n`;

test("Luồng bản nháp: tiến độ mới nhất, bỏ dòng đang nhận dở", () => {
  const text =
    line({ event: "progress", found: 0, total: 50, done: 0, chunks: 3 }) +
    line({ event: "progress", found: 20, total: 50, done: 1, chunks: 3 }) +
    '{"event":"progress","fou';
  assert.equal(streamEvents(text).length, 2);
  assert.deepEqual(latestProgress(text), { found: 20, total: 50, done: 1, chunks: 3 });
  assert.equal(latestProgress(""), null);
});

test("Luồng bản nháp: dòng result mang mã trạng thái và kết quả", () => {
  const ok = line({ event: "progress", found: 50, total: 50 }) + line({ event: "result", status: 200, action: "create", draft: { title: "A" } });
  assert.deepEqual(readDraftResult(ok), { status: 200, data: { action: "create", draft: { title: "A" } } });

  const failed = line({ event: "progress", found: 0, total: 50 }) + line({ event: "result", status: 502, message: "Lỗi" });
  assert.deepEqual(readDraftResult(failed), { status: 502, data: { message: "Lỗi" } });

  // Mất kết nối trước dòng result
  assert.deepEqual(readDraftResult(line({ event: "progress", found: 1, total: 50 })), { status: 0, data: null });
});

test("Luồng bản nháp: máy chủ trả JSON thường vẫn đọc được", () => {
  assert.deepEqual(readDraftResult({ action: "ask", message: "?" }), { status: 200, data: { action: "ask", message: "?" } });
  assert.deepEqual(readDraftResult('{"action":"ask","message":"?"}'), { status: 200, data: { action: "ask", message: "?" } });
});
