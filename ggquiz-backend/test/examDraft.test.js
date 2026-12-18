const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CHUNK_SIZE,
  MAX_EXTRACT_QUESTIONS,
  buildExamDraft,
  collectExamQuestions,
  readScan,
  planRanges,
  chunkIsUsable,
  mergeChunkQuestions,
} = require("../domain/examDraft");

const mcq = (seq, prompt = `Câu ${seq}`) => ({ seq, prompt, options: ["a", "b", "c", "d"], answer: "B", explanation: "vì" });
const chunk = (questions, { title = "Phần 1", instruction = "Chọn đáp án đúng.", type = "mcq", passage = "" } = {}) => ({
  sections: [{ title, tasks: [{ type, instruction, passage, questions }] }],
});

test("planRanges chia đều theo cụm, cụm cuối ngắn hơn", () => {
  assert.deepEqual(planRanges(50, 20), [
    { from: 1, to: 20 },
    { from: 21, to: 40 },
    { from: 41, to: 50 },
  ]);
  assert.deepEqual(planRanges(0), []);
  assert.equal(planRanges(100).length, 100 / CHUNK_SIZE);
});

test("readScan chỉ trích khi là đề có sẵn và giới hạn số câu", () => {
  assert.equal(readScan({ action: "create" }), null);
  assert.equal(readScan({ action: "scan", mode: "compose", total: 40 }).extract, false);
  const scan = readScan({ action: "scan", mode: "extract", total: 500, title: "Đề A", durationMinutes: 999 });
  assert.equal(scan.extract, true);
  assert.equal(scan.total, MAX_EXTRACT_QUESTIONS);
  assert.equal(scan.found, 500);
  assert.equal(scan.header.title, "Đề A");
  assert.equal(scan.header.durationMinutes, 300);
});

test("collectExamQuestions bỏ câu ngoài cụm và câu thiếu lựa chọn", () => {
  const data = chunk([mcq(20), mcq(21), mcq(22), { seq: 23, prompt: "x", options: ["a"], answer: "A" }, mcq(41)]);
  const questions = collectExamQuestions(data, { range: { from: 21, to: 40 } });
  assert.deepEqual(
    questions.map((question) => question.seq),
    [21, 22]
  );
  assert.equal(questions[0].options[1].key, "B");
});

test("chunkIsUsable đòi ít nhất một nửa cụm", () => {
  const range = { from: 1, to: 20 };
  assert.equal(chunkIsUsable(new Array(9).fill({}), range), false);
  assert.equal(chunkIsUsable(new Array(10).fill({}), range), true);
  assert.equal(chunkIsUsable([{}], { from: 41, to: 41 }), true);
});

test("mergeChunkQuestions giữ thứ tự, bỏ câu trùng ở ranh giới và nối đề bài bị chia đôi", () => {
  const first = collectExamQuestions(chunk([mcq(2), mcq(1), mcq(3)]), { stamp: "a", range: { from: 1, to: 3 } });
  // Cụm sau lặp lại câu 3 và tiếp tục cùng đề bài, rồi sang phần mới
  const secondData = {
    sections: [
      { title: "PHẦN 1", tasks: [{ type: "mcq", instruction: "Chọn đáp án đúng.", questions: [mcq(3), mcq(4)] }] },
      { title: "Phần 2", tasks: [{ type: "reading", instruction: "Đọc", passage: "Đoạn văn", questions: [mcq(5)] }] },
    ],
  };
  const second = collectExamQuestions(secondData, { stamp: "b" });
  const merged = mergeChunkQuestions([first, second], "z");

  assert.deepEqual(
    merged.map((question) => question.prompt),
    ["Câu 1", "Câu 2", "Câu 3", "Câu 4", "Câu 5"]
  );
  assert.ok(merged.every((question) => !("seq" in question)));
  // "Phần 1" và "PHẦN 1" là cùng một phần, câu 4 nối tiếp đề bài của câu 1–3
  assert.equal(new Set(merged.slice(0, 4).map((question) => question.meta.taskId)).size, 1);
  assert.equal(merged[3].meta.sectionId, "sec-z-0");
  assert.equal(merged[4].meta.sectionId, "sec-z-1");
  assert.equal(merged[4].passage, "Đoạn văn");
});

test("mergeChunkQuestions bỏ câu trùng nội dung khi model không ghi seq", () => {
  const plain = (prompt) => ({ prompt, options: ["a", "b", "c", "d"], answer: "A" });
  const a = collectExamQuestions(chunk([plain("Hỏi 1"), plain("Hỏi 2")]));
  const b = collectExamQuestions(chunk([plain("hỏi 2"), plain("Hỏi 3")]));
  assert.deepEqual(
    mergeChunkQuestions([a, b]).map((question) => question.prompt),
    ["Hỏi 1", "Hỏi 2", "Hỏi 3"]
  );
});

test("buildExamDraft vẫn nhận bản nháp soạn một lượt", () => {
  const draft = buildExamDraft({ title: "Đề", ...chunk([mcq(1)]) });
  assert.equal(draft.questions.length, 1);
  assert.equal("seq" in draft.questions[0], false);
  assert.equal(buildExamDraft({ sections: [] }), null);
});
