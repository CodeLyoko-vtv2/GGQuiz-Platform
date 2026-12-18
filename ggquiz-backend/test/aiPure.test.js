// Khóa hành vi các hàm thuần đã tách khỏi controllers/aiController.js (domain/ai*.js, textChunking.js, languages.js).
// test/fixtures/aiPure.golden.json là kết quả CHỤP TỪ MÃ CŨ (khi các hàm này còn nằm trong controller) trên cùng
// bộ ca: sau khi tách, kết quả phải y hệt. Ca có `seed` dùng bộ sinh số giả ngẫu nhiên cố định.
const test = require("node:test");
const assert = require("node:assert/strict");
const golden = require("./fixtures/aiPure.golden.json");
const cards = require("../domain/aiCards");
const parsing = require("../domain/aiParsing");
const attachments = require("../domain/aiAttachments");
const chunking = require("../domain/textChunking");
const languages = require("../domain/languages");

const functions = { ...cards, ...parsing, ...attachments, ...chunking, ...languages };
const seeded = (seed) => {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};

test("hàm thuần tách khỏi aiController cho kết quả y hệt mã cũ", () => {
  assert.ok(golden.length >= 80);
  golden.forEach(({ fn, args, seed, result }, index) => {
    assert.equal(typeof functions[fn], "function", `${fn} phải được export`);
    const call = seed ? [...args, seeded(seed)] : args;
    assert.deepEqual(functions[fn](...call), result, `#${index} ${fn}(${JSON.stringify(args).slice(0, 80)})`);
  });
});

test("chia đoạn dịch: mỗi đoạn không quá giới hạn byte và ghép lại đủ chữ", () => {
  const text = "Học ngoại ngữ cần kiên trì mỗi ngày. Đừng bỏ cuộc! 这是一个很长的句子，用来测试。\nDòng mới ở đây.";
  const chunks = chunking.splitIntoChunks(text, 80);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) assert.ok(Buffer.byteLength(chunk.text, "utf8") <= 80);
  const rebuilt = chunks.map((chunk) => chunk.text + chunk.joiner).join("");
  assert.equal(rebuilt.replace(/\s+/g, ""), text.replace(/\s+/g, ""));
});

test("câu thành thẻ: dùng bộ sinh số truyền vào, mặc định vẫn là Math.random", () => {
  const first = cards.splitSentenceToCard("một hai ba bốn năm", () => 0);
  assert.deepEqual(first, { term: "một", definition: "hai ba bốn năm" });
  const last = cards.splitSentenceToCard("một hai ba bốn năm", () => 0.999);
  assert.deepEqual(last, { term: "một hai ba bốn", definition: "năm" });
  const card = cards.splitSentenceToCard("alpha beta gamma");
  assert.equal(`${card.term} ${card.definition}`, "alpha beta gamma");
});
