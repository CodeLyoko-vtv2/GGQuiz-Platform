import test from "node:test";
import assert from "node:assert/strict";
import { findTextMismatches, questionsToSections, normalizeFormatId } from "../src/domain/examSections.js";
import { expandSection, parseSmartExam } from "../src/utils/parseSmartExam.js";
import {
  ANY,
  OTHER,
  GRADE_PRESETS,
  SUBJECT_PRESETS,
  joinChoice,
  joinDuration,
  joinQuestionCount,
  isMissingCustom,
  splitChoice,
  splitDuration,
  ALL_SUBJECTS,
  PRESET_SUBJECTS,
  activeSubject,
  matchesSubject,
  subjectChoices,
} from "../src/domain/examMeta.js";
import { paginateGroups, unansweredByPage } from "../src/domain/examPages.js";
import { guardStateOf, liveExamBlocks } from "../src/domain/liveExamGuards.js";

const meta = (sectionId, taskId, sectionTitle, instruction = "", extra = {}) => ({
  sectionId,
  taskId,
  sectionTitle,
  instruction,
  starter: "",
  expectedAnswer: "",
  ...extra,
});
const abcd = (texts) => texts.map((text, i) => ({ key: "ABCD"[i], text }));

// Một bí kíp đủ các dạng, giống dữ liệu GET /exams/:id trả về
const EXAM = [
  { id: 1, type: "mcq", prompt: "Choose the best answer.", options: abcd(["go", "goes", "going", "gone"]), correctKey: "B", explanation: "Chủ ngữ số ít.\nDòng hai.", meta: meta("s1", "t1", "Phần I: Ngữ pháp", "Mark the letter A, B, C or D.") },
  { id: 2, type: "mcq", prompt: "Line one\nline two of prompt", options: abcd(["a1", "b1", "c1", "d1"]), correctKey: "D", explanation: "", meta: meta("s1", "t1", "Phần I: Ngữ pháp", "Mark the letter A, B, C or D.") },
  { id: 3, type: "pronunciation", prompt: "(3)", options: abcd(["dedicated", "animation", "sales", "general"]), correctKey: "D", explanation: "", meta: meta("s1", "t2", "Phần I: Ngữ pháp") },
  { id: 4, type: "cloze", prompt: "(10)", passage: "The festival is (10) ___ and fun.", options: abcd(["inspiring", "inspiration", "inspire", "inspirationally"]), correctKey: "A", explanation: "Tính từ.", meta: meta("s2", "t3", "Phần II: Đọc", "Read the passage.") },
  { id: 5, type: "reading", prompt: "Which is the best title?", passage: "The library is quiet.", options: abcd(["Market", "Library", "Match", "Class"]), correctKey: "B", explanation: "", meta: meta("s2", "t4", "Phần II: Đọc", "The library is quiet.") },
  { id: 6, type: "listening_tf", prompt: "Tom goes by bus.", audioUrl: "data:audio/mp3;base64,AAA", options: [{ key: "A", text: "True" }, { key: "B", text: "False" }], correctKey: "B", explanation: "", meta: meta("s3", "t5", "Phần III: Nghe") },
  { id: 7, type: "word_form", prompt: "Developing ____ thinking. (CRITIC)", options: [], correctKey: "critical", explanation: "", meta: meta("s4", "t6", "Phần IV: Viết") },
  { id: 8, type: "word_form", prompt: "She is very ____. (BEAUTY)", options: [], correctKey: "beautiful", explanation: "Tính từ sau very.", meta: meta("s4", "t6", "Phần IV: Viết") },
  { id: 9, type: "sentence_rewrite", prompt: "Our classroom is hot. (BECAUSE)", options: [], correctKey: "I don't like our classroom because it is hot.", explanation: "", meta: meta("s4", "t7", "Phần IV: Viết", "", { starter: "I don't like" }) },
  { id: 10, type: "writing", prompt: "Write a paragraph about your holiday.", options: [], correctKey: "", explanation: "", meta: meta("s4", "t8", "Phần IV: Viết") },
  { id: 11, type: "speaking", prompt: "Introduce yourself.", options: [], correctKey: "", explanation: "", meta: meta("s5", "t9", "Phần V: Nói") },
];

test("questionsToSections: giữ phần thi, đề bài và đọc ngược lại đúng từng câu", () => {
  const sections = questionsToSections(EXAM);
  assert.deepEqual(sections.map((section) => section.sectionTitle), [
    "Phần I: Ngữ pháp",
    "Phần II: Đọc",
    "Phần III: Nghe",
    "Phần IV: Viết",
    "Phần V: Nói",
  ]);
  assert.deepEqual(sections[0].tasks.map((task) => task.type), ["mcq", "pronunciation"]);
  assert.equal(sections[0].tasks[0].instruction, "Mark the letter A, B, C or D.");
  assert.equal(sections[2].tasks[0].audioUrl, "data:audio/mp3;base64,AAA");
  // Đoạn văn trùng "Đề bài chung" thì không chép vào nội dung câu hỏi
  assert.ok(!sections[1].tasks[1].body.includes("The library is quiet.\n\nCâu"));
  assert.ok(sections[1].tasks[0].body.startsWith("The festival is (10)"));

  const rebuilt = sections.flatMap((section) => expandSection(section));
  assert.equal(rebuilt.length, EXAM.length);
  rebuilt.forEach((question, index) => {
    const original = EXAM[index];
    assert.equal(question.type, original.type, `câu ${index + 1}`);
    assert.equal(question.prompt, original.prompt, `câu ${index + 1}`);
    assert.deepEqual(question.options, original.options, `câu ${index + 1}`);
    assert.equal(question.correctKey, original.correctKey, `câu ${index + 1}`);
    assert.equal(question.explanation, original.explanation, `câu ${index + 1}`);
    assert.equal(question.meta.sectionId, original.meta.sectionId);
    assert.equal(question.meta.taskId, original.meta.taskId);
  });
  assert.equal(rebuilt[8].meta.starter, "I don't like");
  assert.equal(rebuilt[3].passage, "The festival is (10) ___ and fun.");
  assert.equal(rebuilt[4].passage, "The library is quiet.");
  assert.deepEqual(findTextMismatches(EXAM, sections), []);
});

test("questionsToSections: câu cũ không có phần thi gom một phần, dùng tên dự phòng", () => {
  const old = [
    { id: 1, type: "standard", prompt: "First question", options: abcd(["a", "b", "c", "d"]), correctKey: "A" },
    { id: 2, type: "standard", prompt: "Second question", options: abcd(["a", "b", "c", "d"]), correctKey: "C" },
  ];
  const sections = questionsToSections(old, { fallbackTitle: (i) => `Phần ${i + 1}` });
  assert.equal(sections.length, 1);
  assert.equal(sections[0].sectionTitle, "Phần 1");
  assert.equal(sections[0].tasks[0].type, "mcq");
  assert.deepEqual(findTextMismatches(old, sections), []);
});

test("findTextMismatches: báo câu có dòng trông giống đáp án", () => {
  const tricky = [{ id: 1, type: "mcq", prompt: "Pick a) or b) below", options: abcd(["w", "x", "y", "z"]), correctKey: "A", meta: meta("s", "t", "P") }];
  assert.deepEqual(findTextMismatches(tricky, questionsToSections(tricky)), [1]);
});

test("parseSmartExam: Điền từ / Viết câu theo mẫu, dòng ** là đáp án", () => {
  const [word] = parseSmartExam("Câu 1: Developing ____ thinking. (CRITIC)\n** critical", "word_form").questions;
  assert.equal(word.correctKey, "critical");
  assert.equal(word.explanation, "");
  const [both] = parseSmartExam("Câu 1: x (Y)\nĐáp án: yes\n** vì sao", "word_form").questions;
  assert.equal(both.correctKey, "yes");
  assert.equal(both.explanation, "vì sao");
  // Dạng khác giữ nguyên: ** là lời giải
  const [essay] = parseSmartExam("Câu 1: Viết đoạn văn\n** gợi ý chấm", "writing").questions;
  assert.equal(essay.correctKey, "");
  assert.equal(essay.explanation, "gợi ý chấm");
  assert.equal(normalizeFormatId("listening"), "listening_mcq");
});

test("examMeta: mục Khác, Tự chọn và thời gian", () => {
  assert.deepEqual(splitChoice("", GRADE_PRESETS), { option: ANY, custom: "" });
  assert.deepEqual(splitChoice("TOEFL iBT", GRADE_PRESETS), { option: "TOEFL iBT", custom: "" });
  assert.deepEqual(splitChoice("Luyện thi THPT", GRADE_PRESETS), { option: OTHER, custom: "Luyện thi THPT" });
  assert.deepEqual(splitChoice(null, SUBJECT_PRESETS), { option: ANY, custom: "" });
  assert.equal(joinChoice({ option: OTHER, custom: "  Tiếng  Pháp " }), "Tiếng Pháp");
  assert.equal(joinChoice({ option: "Lớp 9", custom: "rác" }), "Lớp 9");
  assert.equal(isMissingCustom({ option: OTHER, custom: " " }), true);
  assert.deepEqual(splitDuration(45), { option: "45", custom: "" });
  assert.deepEqual(splitDuration(50), { option: OTHER, custom: "50" });
  assert.equal(joinDuration({ option: OTHER, custom: "120" }), 120);
  assert.equal(joinDuration({ option: OTHER, custom: "2" }), null);
  assert.equal(joinDuration({ option: OTHER, custom: "" }), null);
  assert.equal(joinQuestionCount({ option: "60", custom: "" }), 60);
  assert.equal(joinQuestionCount({ option: OTHER, custom: "500" }), null);
});

test("paginateGroups: mỗi phần thi một trang, biết câu nào ở trang nào", () => {
  const q = (index, sectionId, sectionTitle) => ({ question: { id: index, meta: { sectionId, sectionTitle } }, index });
  const groups = [
    { sectionTitle: "I", items: [q(0, "a", "I"), q(1, "a", "I")] },
    { sectionTitle: "I", items: [q(2, "a", "I")] },
    { sectionTitle: "II", items: [q(3, "b", "II")] },
  ];
  const { pages, pageOf } = paginateGroups(groups);
  assert.equal(pages.length, 2);
  assert.deepEqual(pages[0].indexes, [0, 1, 2]);
  assert.equal(pages[0].groups.length, 2);
  assert.equal(pages[1].title, "II");
  assert.deepEqual(pageOf, [0, 0, 0, 1]);
  // Đề cũ không có thông tin phần thi: một trang
  assert.equal(paginateGroups([{ items: [{ question: { id: 1 }, index: 0 }] }, { items: [{ question: { id: 2 }, index: 1 }] }]).pages.length, 1);
});

test("liveExamBlocks (web): khớp quy tắc máy chủ", () => {
  const session = { status: "live", remainingSeconds: 30, stats: { total: 3, submitted: 1, quit: 1 } };
  assert.deepEqual(guardStateOf(session), { status: "live", remainingSeconds: 30, total: 3, finished: 2 });
  assert.equal(liveExamBlocks(guardStateOf(session)).end, "PENDING_SUBMISSIONS");
  assert.equal(liveExamBlocks({ ...guardStateOf(session), finished: 3 }).end, null);
  assert.equal(liveExamBlocks({ status: "lobby", total: 0 }).start, "NO_CANDIDATES");
  assert.equal(liveExamBlocks({ status: "lobby", total: 0 }).cancel, null);
});

test("unansweredByPage: câu bỏ trống nhóm theo Phần thi, phần đã làm đủ thì bỏ qua", () => {
  const pages = [
    { key: "a", title: "Nghe", indexes: [0, 1, 2] },
    { key: "b", title: "Đọc", indexes: [3, 4] },
    { key: "c", title: "Viết", indexes: [5] },
  ];
  const answered = new Set([0, 2, 3, 4]);
  assert.deepEqual(unansweredByPage(pages, (index) => answered.has(index)), [
    { pageIndex: 0, key: "a", title: "Nghe", indexes: [1] },
    { pageIndex: 2, key: "c", title: "Viết", indexes: [5] },
  ]);
  assert.deepEqual(unansweredByPage(pages, () => true), []);
  assert.deepEqual(unansweredByPage([], () => false), []);
});

test("subjectChoices: môn có sẵn rồi môn tự nhập, mỗi tên một lần, bỏ 'Khác'", () => {
  assert.ok(!PRESET_SUBJECTS.includes(OTHER));
  assert.deepEqual(subjectChoices([]), PRESET_SUBJECTS);
  const choices = subjectChoices(["Toán", "tiếng anh", " Vật  lý ", "toán", "", null, "Hóa học"]);
  assert.deepEqual(choices, [...PRESET_SUBJECTS, "Hóa học", "Toán", "Vật lý"]);
});

test("lọc môn học: Tất cả, không phân biệt hoa thường, môn không còn thì về Tất cả", () => {
  const choices = subjectChoices(["Toán"]);
  assert.equal(activeSubject("toán", choices), "Toán");
  assert.equal(activeSubject("Sinh học", choices), ALL_SUBJECTS);
  assert.equal(matchesSubject({ subject: "Tiếng Anh" }, ALL_SUBJECTS), true);
  assert.equal(matchesSubject({ subject: "tiếng anh" }, "Tiếng Anh"), true);
  assert.equal(matchesSubject({ subject: "" }, "Tiếng Anh"), false);
  assert.equal(matchesSubject({}, "Tiếng Anh"), false);
});
