const test = require("node:test");
const assert = require("node:assert/strict");
const { planQuestionSync } = require("../domain/examQuestionSync");
const { readGrade, readSubject, readDuration } = require("../domain/examMeta");
const { liveExamBlocks, blockMessage, shouldAutoEnd } = require("../domain/liveExamGuards");
const { collectExamQuestions } = require("../domain/examDraft");

const question = (prompt, extra = {}) => ({
  prompt,
  type: "mcq",
  audioUrl: null,
  passage: null,
  options: ["A", "B", "C", "D"].map((key) => ({ key, text: `${prompt}-${key}` })),
  correctKey: "A",
  explanation: null,
  meta: { sectionId: "s1", taskId: "t1", sectionTitle: "Phần 1", instruction: "", starter: "", expectedAnswer: "A" },
  ...extra,
});
const stored = (id, prompt, sortOrder, extra) => ({ id, examId: 9, ...question(prompt, extra), sortOrder });
const next = (list) => list.map((item, sortOrder) => ({ ...item, sortOrder }));

test("planQuestionSync: không đổi gì thì không ghi gì", () => {
  const current = [stored(1, "a", 0), stored(2, "b", 1)];
  const plan = planQuestionSync(current, next([question("a"), question("b")]));
  assert.equal(plan.changed, false);
  assert.deepEqual(plan.creates, []);
  assert.deepEqual(plan.updates, []);
  assert.deepEqual(plan.deletes, []);
});

test("planQuestionSync: chèn câu mới ở đầu giữ id các câu cũ, chỉ đổi vị trí", () => {
  const current = [stored(1, "a", 0), stored(2, "b", 1)];
  const plan = planQuestionSync(current, next([question("mới"), question("a"), question("b")]));
  assert.equal(plan.creates.length, 1);
  assert.equal(plan.creates[0].prompt, "mới");
  assert.deepEqual(plan.updates.map((item) => [item.id, item.data.sortOrder]), [[1, 1], [2, 2]]);
  assert.deepEqual(plan.deletes, []);
});

test("planQuestionSync: sửa đáp án vẫn giữ id, câu bị bỏ thì xóa", () => {
  const current = [stored(1, "a", 0), stored(2, "b", 1), stored(3, "c", 2)];
  const plan = planQuestionSync(current, next([question("a", { correctKey: "C" }), question("c")]));
  assert.deepEqual(plan.updates.map((item) => item.id).sort(), [1, 3]);
  assert.equal(plan.updates.find((item) => item.id === 1).data.correctKey, "C");
  assert.deepEqual(plan.deletes, [2]);
  assert.equal(plan.creates.length, 0);
});

test("planQuestionSync: hai câu trùng nội dung mỗi câu giữ một id", () => {
  const current = [stored(1, "x", 0), stored(2, "x", 1)];
  const plan = planQuestionSync(current, next([question("x"), question("x"), question("x")]));
  assert.equal(plan.creates.length, 1);
  assert.deepEqual(plan.deletes, []);
});

test("examMeta: khối lớp rỗng là Tự chọn, môn học và thời gian được kiểm tra", () => {
  assert.equal(readGrade(""), "");
  assert.equal(readGrade("  TOEFL   iBT "), "TOEFL iBT");
  assert.equal(readGrade("x".repeat(51)), null);
  assert.equal(readSubject(""), null);
  assert.equal(readSubject(" Tiếng  Anh "), "Tiếng Anh");
  assert.equal(readSubject("x".repeat(61)), undefined);
  assert.equal(readDuration("45"), 45);
  assert.equal(readDuration(4), null);
  assert.equal(readDuration(301), null);
  assert.equal(readDuration(12.5), null);
});

test("liveExamBlocks: bắt đầu cần ít nhất một thí sinh, hủy chỉ khi chưa bắt đầu", () => {
  assert.equal(liveExamBlocks({ status: "lobby", total: 0 }).start, "NO_CANDIDATES");
  assert.equal(liveExamBlocks({ status: "lobby", total: 1 }).start, null);
  assert.equal(liveExamBlocks({ status: "lobby", total: 0 }).cancel, null);
  assert.equal(liveExamBlocks({ status: "lobby", total: 3 }).end, "NOT_STARTED");
  assert.equal(liveExamBlocks({ status: "live", total: 3 }).cancel, "RUNNING");
  assert.equal(liveExamBlocks({ status: "ended" }).start, "ENDED");
});

test("liveExamBlocks: kết thúc khi mọi thí sinh đã nộp hoặc hết giờ", () => {
  const live = { status: "live", total: 3, finished: 2, remainingSeconds: 120 };
  assert.equal(liveExamBlocks(live).end, "PENDING_SUBMISSIONS");
  assert.equal(liveExamBlocks({ ...live, finished: 3 }).end, null);
  assert.equal(liveExamBlocks({ ...live, remainingSeconds: 0 }).end, null);
  assert.match(blockMessage("end", "PENDING_SUBMISSIONS"), /chưa nộp/);
  assert.equal(blockMessage("end", null), null);
});

test("shouldAutoEnd: phòng đang thi tự kết thúc khi mọi thí sinh đã nộp", () => {
  assert.equal(shouldAutoEnd({ status: "live", total: 3, finished: 3 }), true);
  assert.equal(shouldAutoEnd({ status: "live", total: 3, finished: 2 }), false);
  assert.equal(shouldAutoEnd({ status: "live", total: 0, finished: 0 }), false);
  assert.equal(shouldAutoEnd({ status: "lobby", total: 2, finished: 2 }), false);
  assert.equal(shouldAutoEnd({ status: "ended", total: 2, finished: 2 }), false);
});

test("collectExamQuestions: câu nghe True/False từ bản nháp AI", () => {
  const questions = collectExamQuestions({
    sections: [
      {
        title: "Nghe",
        tasks: [
          {
            type: "listening_tf",
            script: "Tom goes to school by bus.",
            scriptLang: "en",
            questions: [
              { prompt: "Tom goes by bus.", options: ["True", "False"], answer: "True" },
              { prompt: "Tom walks.", answer: "B" },
              { prompt: "Không rõ.", answer: "C" },
            ],
          },
          { type: "listening_tf", questions: [{ prompt: "Thiếu lời thoại", answer: "A" }] },
        ],
      },
    ],
  });
  assert.equal(questions.length, 2);
  assert.deepEqual(questions.map((item) => [item.type, item.correctKey]), [["listening_tf", "A"], ["listening_tf", "B"]]);
  assert.deepEqual(questions[0].options, [{ key: "A", text: "True" }, { key: "B", text: "False" }]);
  assert.equal(questions[0].script, "Tom goes to school by bus.");
  assert.notEqual(questions[0].options, questions[1].options);
});

test("planQuestionSync: meta đọc từ jsonb (khóa bị sắp lại) vẫn là không đổi", () => {
  const original = question("a");
  const reordered = Object.fromEntries(Object.entries(original.meta).reverse());
  const plan = planQuestionSync([{ id: 1, ...original, meta: reordered, sortOrder: 0 }], next([question("a")]));
  assert.equal(plan.changed, false);
});
