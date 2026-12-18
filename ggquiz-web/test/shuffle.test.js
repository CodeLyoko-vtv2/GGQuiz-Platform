import test from "node:test";
import assert from "node:assert/strict";
import { shuffle } from "../src/domain/shuffle.js";

test("shuffle giữ nguyên phần tử, không sửa mảng gốc", () => {
  const source = [1, 2, 3, 4, 5, 6];
  const result = shuffle(source);
  assert.deepEqual([...result].sort(), source);
  assert.deepEqual(source, [1, 2, 3, 4, 5, 6]);
  assert.notEqual(result, source);
});

test("shuffle theo hạt giống cố định cho thứ tự lặp lại được (random truyền vào)", () => {
  const seeded = () => { let n = 0; return () => ((n += 0.37) % 1); };
  assert.deepEqual(shuffle(["a", "b", "c", "d"], seeded()), shuffle(["a", "b", "c", "d"], seeded()));
});

test("shuffle xử lý mảng rỗng và một phần tử", () => {
  assert.deepEqual(shuffle([]), []);
  assert.deepEqual(shuffle(["x"]), ["x"]);
});
