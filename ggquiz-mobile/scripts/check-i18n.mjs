// Kiểm tra bản dịch của mobile: mọi câu t("...") / msg("...") trong src phải có ở en, zh, ko, ja
// (từ điển của web HOẶC src/i18n/messages của mobile). Báo thêm câu riêng của mobile không còn dùng và
// tham số {x} không khớp giữa bản gốc và bản dịch. Chạy: npm run i18n:check
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = ["en", "zh", "ko", "ja"];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name === "messages") continue;
      yield* walk(full);
    } else if (/\.(ts|tsx)$/.test(name)) yield full;
  }
}

// t("...") hoặc t('...') hoặc msg("...") với chuỗi thường (không nối, không biến)
const CALL = /\b(?:t|msg)\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
const used = new Map();
for (const file of walk(join(root, "src"))) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(CALL)) {
    const literal = match[1];
    let value;
    try {
      value = literal.startsWith("'") ? JSON.parse(`"${literal.slice(1, -1).replace(/"/g, '\\"').replace(/\\'/g, "'")}"`) : JSON.parse(literal);
    } catch {
      continue;
    }
    if (!used.has(value)) used.set(value, file.replace(root, "").replace(/\\/g, "/"));
  }
}

const load = async (path) => (await import(pathToFileURL(path).href)).default;
const placeholders = (value) => [...String(typeof value === "object" ? value.other : value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

let problems = 0;
const report = (line) => {
  problems += 1;
  console.log(line);
};

const mobileKeys = new Set();
for (const locale of LOCALES) {
  const web = await load(join(root, `../ggquiz-web/src/i18n/messages/${locale}.js`));
  const mobileFile = join(root, `src/i18n/messages/${locale}.ts`);
  // .ts không import trực tiếp được bằng Node thuần: đọc phần literal object
  const source = readFileSync(mobileFile, "utf8");
  const body = source.slice(source.indexOf("= {") + 2, source.lastIndexOf("};") + 1);
  const mobile = body.trim() === "{}" ? {} : Function(`"use strict"; return (${body});`)();
  Object.keys(mobile).forEach((key) => mobileKeys.add(key));
  const all = { ...web, ...mobile };
  for (const [key, file] of used) {
    const plain = key.split("##")[0];
    if (!(key in all) && !(plain in all)) report(`[${locale}] thiếu: "${key}"  (${file})`);
    else {
      const value = all[key] ?? all[plain];
      if (placeholders(plain) !== placeholders(value)) report(`[${locale}] lệch tham số: "${key}"`);
    }
  }
}
for (const key of mobileKeys) if (!used.has(key)) report(`câu riêng của mobile không còn dùng: "${key}"`);

console.log(problems ? `\n${problems} vấn đề.` : `i18n mobile: ${used.size} câu, 4 ngôn ngữ, 0 lỗi.`);
process.exit(problems ? 1 : 0);
