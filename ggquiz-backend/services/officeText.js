// Đọc đầy đủ nội dung tệp PowerPoint và Excel cho Thần thú hộ mệnh: chữ trên từng slide (kèm bảng, sơ đồ,
// biểu đồ, ghi chú) và từng trang tính theo hàng/cột (cả số, ngày, kết quả công thức).
//
// Khác bộ đọc của công cụ Từ điển (chỉ lấy chữ cần dịch), ở đây số liệu và cấu trúc phải giữ nguyên.

const JSZip = require("jszip");
const path = require("path");
const { decodeHtmlEntities } = require("./htmlText");

// Chặn tệp nén nhỏ nhưng giải nén ra khổng lồ
const MAX_PART_BYTES = 60 * 1024 * 1024;

async function readPart(zip, name) {
  const file = zip.file(name);
  if (!file) return "";
  if (file._data?.uncompressedSize > MAX_PART_BYTES) return "";
  return file.async("string");
}

const attr = (attrs, name) => {
  const match = attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`));
  return match ? decodeHtmlEntities(match[1]) : "";
};

/** Quan hệ của một phần trong gói Office: { id: đường dẫn đầy đủ tới phần được trỏ tới }. */
async function readRels(zip, part) {
  const xml = await readPart(zip, path.posix.join(path.posix.dirname(part), "_rels", `${path.posix.basename(part)}.rels`));
  const rels = {};
  for (const match of xml.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    if (attr(match[1], "TargetMode") === "External") continue;
    const target = attr(match[1], "Target");
    rels[attr(match[1], "Id")] = target.startsWith("/")
      ? target.slice(1)
      : path.posix.join(path.posix.dirname(part), target);
  }
  return rels;
}

const byNumber = (a, b) => Number(a.match(/(\d+)\.xml$/i)[1]) - Number(b.match(/(\d+)\.xml$/i)[1]);
const partsLike = (zip, pattern) => Object.keys(zip.files).filter((name) => pattern.test(name)).sort(byNumber);

/* ---------- PowerPoint ---------- */

function paragraphs(xml) {
  return xml
    .split("</a:p>")
    .map((block) => {
      let line = "";
      for (const match of block.matchAll(/<(a|m):t(?:\s[^>]*)?>([^<]*)<\/\1:t>|<a:br\b[^>]*>|<a:tab\b[^>]*\/>/g)) {
        if (match[2] !== undefined) line += decodeHtmlEntities(match[2]);
        else line += match[0].startsWith("<a:br") ? "\n" : "\t";
      }
      return line.trim();
    })
    .filter(Boolean);
}

/** Chữ trên một slide theo thứ tự xuất hiện; bảng được ghi mỗi hàng một dòng. */
function slideLines(xml) {
  const content = xml
    .replace(/<mc:Fallback\b[\s\S]*?<\/mc:Fallback>/g, "")
    // Ô số trang, ngày tháng, chân trang không phải nội dung bài
    .replace(/<p:sp\b[\s\S]*?<\/p:sp>/g, (shape) => (/<p:ph\b[^>]*type="(sldNum|dt|ftr|hdr)"/.test(shape) ? "" : shape));

  const lines = [];
  let last = 0;
  // Ảnh và bảng được xử lý riêng, chữ thường lấy ở các đoạn xen giữa
  for (const match of content.matchAll(/<a:tbl\b[\s\S]*?<\/a:tbl>|<p:pic\b[\s\S]*?<\/p:pic>/g)) {
    lines.push(...paragraphs(content.slice(last, match.index)));
    if (match[0].startsWith("<a:tbl")) {
      for (const row of match[0].split("</a:tr>")) {
        const cells = row.split("</a:tc>").slice(0, -1).map((cell) => paragraphs(cell).join(" "));
        if (cells.some(Boolean)) lines.push(cells.join(" | "));
      }
    } else {
      // Mô tả thay thế của ảnh (nếu người soạn hoặc PowerPoint có ghi); bỏ qua khi chỉ là tên tệp
      const alt = attr(match[0].match(/<p:cNvPr\b([^>]*)>/)?.[1] || "", "descr").replace(/\s+/g, " ").trim();
      if (alt && !/\.(png|jpe?g|gif|bmp|svg|webp)$/i.test(alt)) lines.push(`[Hình ảnh: ${alt}]`);
    }
    last = match.index + match[0].length;
  }
  lines.push(...paragraphs(content.slice(last)));
  return lines;
}

const cachedValues = (xml) =>
  [...xml.matchAll(/<c:v>([^<]*)<\/c:v>/g)].map((match) => decodeHtmlEntities(match[1]));

function chartLines(xml) {
  const title = xml.match(/<c:title>[\s\S]*?<\/c:title>/)?.[0];
  const lines = [`[Biểu đồ${title ? `: ${paragraphs(title).join(" ")}` : ""}]`];
  for (const [series] of xml.matchAll(/<c:ser>[\s\S]*?<\/c:ser>/g)) {
    const name = cachedValues(series.match(/<c:tx>[\s\S]*?<\/c:tx>/)?.[0] || "").join(" ");
    const labels = cachedValues(series.match(/<c:(cat|xVal)>[\s\S]*?<\/c:\1>/)?.[0] || "");
    const values = cachedValues(series.match(/<c:(val|yVal)>[\s\S]*?<\/c:\1>/)?.[0] || "");
    const points = values.slice(0, 100).map((value, index) => (labels[index] ? `${labels[index]}: ${value}` : value));
    lines.push(`- ${name || "Chuỗi dữ liệu"}: ${points.join("; ")}`);
  }
  return lines;
}

async function slidePaths(zip) {
  // Thứ tự trình chiếu nằm trong presentation.xml: kéo đổi chỗ slide không đổi tên tệp
  const presentation = await readPart(zip, "ppt/presentation.xml");
  const rels = await readRels(zip, "ppt/presentation.xml");
  const ordered = [...presentation.matchAll(/<p:sldId\b[^>]*\br:id="([^"]+)"/g)]
    .map((match) => rels[match[1]])
    .filter((name) => name && zip.file(name));
  return ordered.length ? ordered : partsLike(zip, /^ppt\/slides\/slide\d+\.xml$/i);
}

async function extractSlides(zip, maxChars) {
  const slides = await slidePaths(zip);
  const sections = [];
  let size = 0;

  for (const [index, name] of slides.entries()) {
    const xml = await readPart(zip, name);
    const lines = slideLines(xml);
    let notes = [];

    for (const target of Object.values(await readRels(zip, name))) {
      if (/\/diagrams\/data\d*\.xml$/i.test(target)) {
        lines.push(...paragraphs(await readPart(zip, target)));
      } else if (/\/charts\/chart\w*\.xml$/i.test(target)) {
        lines.push(...chartLines(await readPart(zip, target)));
      } else if (/\/notesSlides\//i.test(target)) {
        notes = slideLines(await readPart(zip, target));
      }
    }

    const hidden = /<p:sld\b[^>]*\bshow="(0|false)"/.test(xml);
    let section = `## Slide ${index + 1}${hidden ? " (đang ẩn)" : ""}\n`;
    section += lines.join("\n") || "(slide này chỉ có hình ảnh, không có chữ)";
    if (notes.length) section += `\nGhi chú của người trình bày: ${notes.join(" ")}`;

    sections.push(section);
    size += section.length;
    if (size > maxChars) break;
  }

  return {
    text: sections.join("\n\n"),
    summary: `${slides.length} slide`,
    cut: size > maxChars || sections.length < slides.length,
  };
}

/* ---------- Excel ---------- */

function richText(xml) {
  const plain = xml.replace(/<(?:x:)?rPh\b[\s\S]*?<\/(?:x:)?rPh>/g, ""); // chữ phiên âm đi kèm
  return [...plain.matchAll(/<(?:x:)?t(?:\s[^>]*)?>([^<]*)<\/(?:x:)?t>/g)]
    .map((match) => decodeHtmlEntities(match[1]))
    .join("");
}

/** Kiểu hiển thị của từng style: "date", "time", "datetime", "percent" hoặc "". */
async function readCellFormats(zip) {
  const xml = await readPart(zip, "xl/styles.xml");
  const custom = {};
  for (const match of xml.matchAll(/<(?:x:)?numFmt\b([^>]*)\/?>/g)) {
    custom[attr(match[1], "numFmtId")] = attr(match[1], "formatCode");
  }
  const kindOf = (id) => {
    const code = custom[id];
    if (code === undefined) {
      const number = Number(id);
      if ((number >= 14 && number <= 17) || (number >= 27 && number <= 36) || (number >= 50 && number <= 58)) return "date";
      if ((number >= 18 && number <= 21) || (number >= 45 && number <= 47)) return "time";
      if (number === 22) return "datetime";
      return number === 9 || number === 10 ? "percent" : "";
    }
    const bare = code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, "");
    if (bare.includes("%")) return "percent";
    if (/general/i.test(bare)) return "";
    const date = /[dy]/i.test(bare);
    const time = /[hs]/i.test(bare);
    if (date && time) return "datetime";
    if (date) return "date";
    return time ? "time" : /m/i.test(bare) ? "date" : "";
  };
  const cellXfs = xml.match(/<(?:x:)?cellXfs\b[\s\S]*?<\/(?:x:)?cellXfs>/)?.[0] || "";
  return [...cellXfs.matchAll(/<(?:x:)?xf\b([^>]*?)\/?>/g)].map((match) => kindOf(attr(match[1], "numFmtId")));
}

const pad = (value) => String(value).padStart(2, "0");

function formatNumber(raw, kind, date1904) {
  const number = Number(raw);
  if (!Number.isFinite(number)) return raw;
  // Excel lưu số thực dạng 0.30000000000000004
  const clean = (value) => String(Number(value.toPrecision(12)));
  if (kind === "percent") return `${clean(number * 100)}%`;
  if (!kind || number < 0 || number > 2958465) return clean(number);

  const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const moment = new Date(epoch + Math.round(number * 86400) * 1000);
  const date = `${pad(moment.getUTCDate())}/${pad(moment.getUTCMonth() + 1)}/${moment.getUTCFullYear()}`;
  const time = `${pad(moment.getUTCHours())}:${pad(moment.getUTCMinutes())}`;
  if (kind === "time") return time;
  return kind === "datetime" && time !== "00:00" ? `${date} ${time}` : date;
}

const columnNumber = (ref) =>
  [...(ref.match(/^[A-Z]+/)?.[0] || "")].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0);

function cellValue(attrs, body, context) {
  const type = attr(attrs, "t");
  if (type === "inlineStr") return richText(body);
  const raw = body.match(/<(?:x:)?v(?:\s[^>]*)?>([^<]*)<\/(?:x:)?v>/)?.[1];
  if (raw === undefined) {
    // Công thức chưa được tính sẵn (tệp do chương trình tạo ra): đưa chính công thức
    const formula = body.match(/<(?:x:)?f(?:\s[^>]*)?>([^<]+)<\/(?:x:)?f>/)?.[1];
    return formula ? `=${decodeHtmlEntities(formula)}` : "";
  }
  if (type === "s") return context.shared[Number(raw)] ?? "";
  if (type === "str" || type === "e" || type === "d") return decodeHtmlEntities(raw);
  if (type === "b") return raw === "1" ? "TRUE" : "FALSE";
  return formatNumber(raw, context.formats[Number(attr(attrs, "s"))], context.date1904);
}

/** Một hàng thành "ô A | ô B | …"; khoảng trống quá rộng thì ghi rõ địa chỉ ô thay vì hàng loạt dấu |. */
function rowText(xml, context) {
  const cells = [];
  let previous = 0;
  for (const match of xml.matchAll(/<(?:x:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:x:)?c>)/g)) {
    const value = cellValue(match[1], match[2] || "", context).replace(/\s*\n\s*/g, " ").trim();
    const ref = attr(match[1], "r");
    const column = columnNumber(ref) || previous + 1;
    if (!value) continue;
    const gap = column - previous - 1;
    if (gap > 10) cells.push(`[${ref}] ${value}`);
    else cells.push(...Array(Math.max(0, gap)).fill(""), value);
    previous = column;
  }
  return cells.join(" | ");
}

async function sheetList(zip) {
  const workbook = await readPart(zip, "xl/workbook.xml");
  const rels = await readRels(zip, "xl/workbook.xml");
  const sheets = [...workbook.matchAll(/<(?:x:)?sheet\b([^>]*?)\/?>/g)]
    .map((match) => ({
      name: attr(match[1], "name"),
      path: rels[attr(match[1], "r:id")],
      hidden: /hidden/i.test(attr(match[1], "state")),
    }))
    .filter((sheet) => sheet.path && zip.file(sheet.path));
  const list = sheets.length
    ? sheets
    : partsLike(zip, /^xl\/worksheets\/sheet\d+\.xml$/i).map((name, index) => ({ name: `Sheet${index + 1}`, path: name }));
  return { list, date1904: /<(?:x:)?workbookPr\b[^>]*date1904="(1|true)"/.test(workbook) };
}

async function extractSheets(zip, maxChars) {
  const shared = await readPart(zip, "xl/sharedStrings.xml");
  const { list, date1904 } = await sheetList(zip);
  const context = {
    shared: [...shared.matchAll(/<(?:x:)?si\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:x:)?si>)/g)].map((match) => richText(match[1] || "")),
    formats: await readCellFormats(zip),
    date1904,
  };

  const sections = [];
  let size = 0;
  let cut = false;

  for (const sheet of list) {
    if (size > maxChars) {
      cut = true;
      break;
    }
    const xml = await readPart(zip, sheet.path);
    const lines = [`## Trang tính "${sheet.name}"${sheet.hidden ? " (đang ẩn)" : ""}`];
    for (const match of xml.matchAll(/<(?:x:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:x:)?row>)/g)) {
      const text = rowText(match[2] || "", context);
      if (!text) continue;
      const line = `${attr(match[1], "r") || lines.length}: ${text}`;
      lines.push(line);
      size += line.length + 1;
      if (size > maxChars) {
        cut = true;
        break;
      }
    }
    if (lines.length === 1) lines.push("(trang tính trống)");
    sections.push(lines.join("\n"));
  }

  return {
    text: sections.length
      ? `Mỗi dòng ghi theo dạng "số hàng: ô cột A | ô cột B | …".\n\n${sections.join("\n\n")}`
      : "",
    summary: `${list.length} trang tính`,
    cut,
  };
}

/**
 * Nội dung của tệp .pptx hoặc .xlsx. Trả về `{ text, summary, cut }`;
 * `cut` = true khi tệp quá dài và chỉ lấy được phần đầu.
 */
async function extractOfficeContent(type, buffer, { maxChars = 150000 } = {}) {
  const zip = await JSZip.loadAsync(buffer);
  const result = type === "pptx" ? await extractSlides(zip, maxChars) : await extractSheets(zip, maxChars);
  return { ...result, text: result.text.slice(0, maxChars), cut: result.cut || result.text.length > maxChars };
}

module.exports = { extractOfficeContent };
