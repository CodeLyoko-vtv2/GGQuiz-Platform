/**
 * Đối chiếu mọi câu trong t() / msg() với từ điển ở src/i18n/messages: thiếu, thừa, lệch tham số.
 * Chạy: npm run i18n:check
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseAst } from "vite";

const SRC = new URL("../src/", import.meta.url);
const MESSAGES = new URL("i18n/messages/", SRC);
const MARKERS = new Set(["t", "msg"]);

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "i18n") return [];
    const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), directory);
    if (entry.isDirectory()) return sourceFiles(url);
    return /\.jsx?$/.test(entry.name) ? [url] : [];
  });
}

function visit(node, onCall) {
  if (Array.isArray(node)) return node.forEach((child) => visit(child, onCall));
  if (!node || typeof node !== "object") return;
  if (node.type === "CallExpression" && MARKERS.has(node.callee.name)) onCall(node);
  Object.values(node).forEach((child) => visit(child, onCall));
}

/** Câu nguồn -> tệp đầu tiên dùng nó. Tham số không phải chuỗi cố định đã được đánh dấu bằng msg(). */
function collectKeys() {
  const keys = new Map();
  sourceFiles(SRC).forEach((url) => {
    const file = fileURLToPath(url);
    visit(parseAst(readFileSync(url, "utf8"), { lang: "jsx" }, file), ({ arguments: [first] }) => {
      if (first?.type === "Literal" && typeof first.value === "string" && !keys.has(first.value)) {
        keys.set(first.value, file);
      }
    });
  });
  return keys;
}

const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort().join(" ");

function checkDictionary(code, messages, keys) {
  const problems = [];
  keys.forEach((file, key) => {
    if (!(key in messages)) problems.push(`thiếu ${JSON.stringify(key)} (${file})`);
  });
  Object.entries(messages).forEach(([key, value]) => {
    if (!keys.has(key)) problems.push(`thừa ${JSON.stringify(key)}`);
    const expected = placeholders(key.split("##")[0]);
    const forms = typeof value === "string" ? [value] : Object.values(value);
    if (forms.some((form) => !form.trim() || placeholders(form) !== expected)) {
      problems.push(`bản dịch rỗng hoặc lệch tham số: ${JSON.stringify(key)}`);
    }
  });
  return problems.map((problem) => `[${code}] ${problem}`);
}

const keys = collectKeys();
const problems = [];
for (const name of readdirSync(MESSAGES)) {
  const { default: messages } = await import(new URL(name, MESSAGES));
  problems.push(...checkDictionary(name.replace(".js", ""), messages, keys));
}

console.log(problems.join("\n"));
console.log(`${keys.size} câu, ${problems.length} lỗi`);
process.exitCode = problems.length ? 1 : 0;
