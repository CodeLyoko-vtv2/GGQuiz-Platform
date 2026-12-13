// Đọc nội dung chữ của một trang web công khai: làm ngữ cảnh cho Thần thú hộ mệnh và để dịch trang web.
//
// Đường link do người dùng gõ nên máy chủ phải tự bảo vệ: chỉ truy cập địa chỉ công khai (kiểm tra
// ngay lúc kết nối và ở từng lần chuyển hướng), giới hạn dung lượng, thời gian và số lần chuyển hướng.

const dns = require("dns");
const http = require("http");
const https = require("https");
const net = require("net");
const zlib = require("zlib");
const { decodeHtmlEntities, htmlToPlainText } = require("./htmlText");

const TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 5;
const MAX_TEXT_BYTES = 4 * 1024 * 1024;
const MAX_PDF_BYTES = 8 * 1024 * 1024;
const MAX_PAGE_CHARS = 60000; // mặc định mỗi trang
// Nhiều nhất một nơi gọi được xin (dịch trang web cần dài hơn hỏi đáp), cũng là phần giữ trong bộ nhớ tạm
const KEEP_PAGE_CHARS = 100000;
const MIN_PAGE_CHARS = 80;
const CACHE_MS = 10 * 60 * 1000;
const CACHE_ENTRIES = 30;

const privateRanges = new net.BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) {
  privateRanges.addSubnet(address, prefix, "ipv4");
}
for (const [address, prefix] of [
  ["::", 96], ["64:ff9b::", 96], ["64:ff9b:1::", 48], ["100::", 64], ["2001::", 32],
  ["2001:db8::", 32], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8],
]) {
  privateRanges.addSubnet(address, prefix, "ipv6");
}

function isPrivateAddress(address) {
  const family = net.isIP(address);
  return !family || privateRanges.check(address, family === 6 ? "ipv6" : "ipv4");
}

class PageError extends Error {
  constructor(reason, { internal = false } = {}) {
    super(reason);
    this.reason = reason;
    // Địa chỉ nội bộ (localhost, mạng LAN) thường là chữ trong đoạn mã, không phải trang cần đọc
    this.internal = internal;
  }
}

const internalError = () =>
  new PageError("đây là địa chỉ nội bộ, không phải trang web công khai", { internal: true });

/** Chỉ nhận http/https tới máy chủ công khai. */
function checkUrl(url) {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new PageError("chỉ đọc được đường link http hoặc https");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  const localName = host === "localhost" || /\.(localhost|local|internal)$/.test(host);
  if (localName || (net.isIP(host) && isPrivateAddress(host))) throw internalError();
}

// Kiểm tra đúng địa chỉ sẽ kết nối tới, nên tên miền trỏ về mạng nội bộ cũng bị chặn
function lookupPublic(hostname, options, callback) {
  dns.lookup(hostname, { family: options.family, hints: options.hints, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || addresses.some((item) => isPrivateAddress(item.address))) {
      return callback(internalError());
    }
    if (options.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
}

function sendRequest(url, signal) {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const request = client.request(
      url,
      {
        method: "GET",
        // Không dùng lại kết nối cũ để địa chỉ nào cũng đi qua lookupPublic
        agent: false,
        lookup: lookupPublic,
        signal,
        headers: {
          // Xưng đúng là chương trình đọc link; nhiều trang (như Wikipedia) yêu cầu điều này
          "User-Agent": "Mozilla/5.0 (compatible; GGQuizBot/1.0; link reader)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,application/pdf;q=0.8,*/*;q=0.5",
          "Accept-Language": "vi,en;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
        },
      },
      resolve
    );
    request.on("error", reject);
    request.end();
  });
}

/** Đọc thân phản hồi (đã giải nén), dừng ở `maxBytes`. */
function readBody(response, maxBytes) {
  const encoding = String(response.headers["content-encoding"] || "").toLowerCase();
  const decoder =
    encoding === "gzip" || encoding === "x-gzip"
      ? zlib.createGunzip()
      : encoding === "deflate"
        ? zlib.createInflate()
        : encoding === "br"
          ? zlib.createBrotliDecompress()
          : null;
  const stream = decoder ? response.pipe(decoder) : response;

  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const done = (truncated) => resolve({ buffer: Buffer.concat(chunks), truncated });
    stream.on("data", (chunk) => {
      if (size + chunk.length > maxBytes) {
        chunks.push(chunk.subarray(0, maxBytes - size));
        done(true);
        // Dừng cả bộ giải nén: tệp nén nhỏ có thể nở ra hàng trăm MB
        stream.removeAllListeners("data");
        stream.destroy();
        response.destroy();
        return;
      }
      size += chunk.length;
      chunks.push(chunk);
    });
    stream.on("end", () => done(false));
    stream.on("error", reject);
    response.on("error", reject);
    response.on("aborted", () => reject(new Error("aborted")));
  });
}

function statusReason(status) {
  if ([401, 403, 429, 451].includes(status)) return `trang chặn truy cập tự động (mã ${status})`;
  if (status === 404 || status === 410) return `không tìm thấy trang (mã ${status}), đường link có thể đã sai hoặc bị gỡ`;
  if (status >= 500) return `máy chủ của trang đang gặp lỗi (mã ${status})`;
  return `trang trả về lỗi (mã ${status})`;
}

function networkReason(error) {
  const code = String(error?.code || "");
  if (error?.name === "AbortError" || code === "ABORT_ERR" || code === "ETIMEDOUT") {
    return "trang phản hồi quá lâu";
  }
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return "không tìm thấy địa chỉ này, hãy kiểm tra lại đường link";
  }
  if (/CERT|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code)) return "chứng chỉ bảo mật của trang không hợp lệ";
  return "không kết nối được tới trang";
}

function decodeText(buffer, contentType) {
  const charset =
    /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ||
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(buffer.subarray(0, 4096).toString("latin1"))?.[1];
  try {
    return new TextDecoder(charset || "utf-8").decode(buffer);
  } catch {
    return buffer.toString("utf8");
  }
}

/** Vị trí [đầu, cuối] của các thẻ `tag` ngoài cùng (tính đúng cả thẻ lồng nhau). */
function findElements(html, tag) {
  const pattern = new RegExp(`<(/?)${tag}(?=[\\s/>])[^>]*>`, "gi");
  const found = [];
  let depth = 0;
  let start = 0;
  let match;
  while ((match = pattern.exec(html))) {
    if (!match[1]) {
      if (match[0].endsWith("/>")) continue;
      if (depth === 0) start = match.index;
      depth += 1;
    } else if (depth > 0) {
      depth -= 1;
      if (depth === 0) found.push([start, pattern.lastIndex]);
    }
  }
  return found;
}

function removeElements(html, tag) {
  let result = "";
  let last = 0;
  for (const [start, end] of findElements(html, tag)) {
    result += `${html.slice(last, start)} `;
    last = end;
  }
  return result + html.slice(last);
}

/** Bỏ các danh sách dài toàn đường link ngắn (menu, chọn ngôn ngữ, thẻ chủ đề). */
function removeLinkLists(html) {
  let result = "";
  let last = 0;
  for (const [start, end] of findElements(html, "ul")) {
    const block = html.slice(start, end);
    const items = block.match(/<li(?=[\s>])/gi)?.length || 0;
    if (items < 10) continue;
    const text = htmlToPlainText(block).replace(/\s/g, "").length;
    const linked = htmlToPlainText((block.match(/<a(?=[\s>])[\s\S]*?<\/a>/gi) || []).join(" ")).replace(/\s/g, "").length;
    if (linked < text * 0.85 || text > items * 25) continue;
    result += `${html.slice(last, start)} `;
    last = end;
  }
  return result + html.slice(last);
}

/** Chữ của một mảnh HTML, giữ lại dấu hiệu tiêu đề, danh sách và cột của bảng. */
function blockText(html) {
  const marked = html
    .replace(/<h[1-3](?=[\s>])[^>]*>/gi, "$&## ")
    .replace(/<li(?=[\s>])[^>]*>/gi, "$&- ")
    .replace(/<\/(td|th)>\s*(?=<(td|th)[\s>])/gi, " | ");
  return htmlToPlainText(marked)
    .split("\n")
    .filter((line) => !/^(-|##|\|)?\s*$/.test(line))
    .join("\n");
}

function longestText(html, tag) {
  return findElements(html, tag)
    .map(([start, end]) => blockText(html.slice(start, end)))
    .reduce((best, text) => (text.length > best.length ? text : best), "");
}

function metaContent(html, key) {
  const tag = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*>`, "i"))?.[0];
  const value = tag?.match(/content=("([^"]*)"|'([^']*)')/i);
  return decodeHtmlEntities(value?.[2] ?? value?.[3] ?? "").trim();
}

/** Nội dung bài báo khai báo trong JSON-LD (dùng khi phần thân trang do JavaScript dựng). */
function jsonLdArticle(html) {
  let best = "";
  const visit = (node, depth) => {
    if (!node || typeof node !== "object" || depth > 5) return;
    if (typeof node.articleBody === "string" && node.articleBody.length > best.length) {
      best = node.articleBody;
    }
    Object.values(node).forEach((child) => visit(child, depth + 1));
  };
  for (const match of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      visit(JSON.parse(match[1]), 0);
    } catch {
      /* JSON-LD hỏng thì bỏ qua */
    }
  }
  return htmlToPlainText(best);
}

/** Tiêu đề và phần chữ chính của trang, bỏ menu, chân trang và mã. */
function extractPage(html) {
  const title = (
    metaContent(html, "og:title") || htmlToPlainText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "")
  ).slice(0, 300);
  const description = metaContent(html, "og:description") || metaContent(html, "description");

  let clean = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|iframe)(?=[\s>])[\s\S]*?<\/\1>/gi, " ");
  for (const tag of ["nav", "aside", "footer"]) clean = removeElements(clean, tag);
  clean = removeLinkLists(clean);

  const bodyStart = clean.search(/<body[\s>]/i);
  let text = blockText(bodyStart >= 0 ? clean.slice(bodyStart) : clean);
  const main = longestText(clean, "main");
  if (main.length >= 400) text = main;
  // Một bài viết chiếm phần lớn trang; trang danh sách (nhiều thẻ nhỏ) thì giữ nguyên cả phần chính
  const article = longestText(clean, "article");
  if (article.length >= 600 && article.length >= text.length * 0.5) text = article;
  if (text.length < 600) {
    const fromJsonLd = jsonLdArticle(html);
    if (fromJsonLd.length > text.length) text = fromJsonLd;
  }

  return { title, description, text };
}

async function loadPage(address, signal) {
  let url = new URL(address);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    checkUrl(url);
    const response = await sendRequest(url, signal);
    const status = response.statusCode;

    if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
      response.destroy();
      url = new URL(response.headers.location, url);
      continue;
    }
    if (status < 200 || status >= 300) {
      response.destroy();
      throw new PageError(statusReason(status));
    }

    const contentType = String(response.headers["content-type"] || "").toLowerCase();
    if (contentType.startsWith("application/pdf")) {
      const { buffer, truncated } = await readBody(response, MAX_PDF_BYTES);
      if (truncated) throw new PageError("tệp PDF ở đường link này quá lớn (tối đa 8MB)");
      const name = decodeURIComponent(url.pathname.split("/").pop() || "tai-lieu.pdf");
      return { title: name, text: "", pdf: buffer.toString("base64"), truncated: false };
    }
    if (contentType && !/^text\/|html|[/+](xml|json)\b/.test(contentType)) {
      response.destroy();
      throw new PageError("đường link này không phải trang web có chữ (ảnh, video hoặc tệp tải xuống)");
    }

    const body = await readBody(response, MAX_TEXT_BYTES);
    const source = decodeText(body.buffer, contentType);
    const isHtml = /html/.test(contentType) || /^\s*<(!doctype html|html)/i.test(source);
    const page = isHtml ? extractPage(source) : { title: "", description: "", text: source.trim() };

    if (/^(just a moment|attention required|access denied|403 forbidden|robot check)/i.test(page.title)) {
      throw new PageError("trang chặn truy cập tự động");
    }
    if (page.text.length < MIN_PAGE_CHARS) {
      throw new PageError("trang không có nội dung chữ đọc được (có thể cần đăng nhập hoặc chỉ hiện sau khi chạy JavaScript)");
    }

    const text = page.description && !page.text.includes(page.description.slice(0, 60))
      ? `${page.description}\n\n${page.text}`
      : page.text;
    return {
      title: page.title,
      text: text.slice(0, KEEP_PAGE_CHARS),
      truncated: body.truncated || text.length > KEEP_PAGE_CHARS,
    };
  }

  throw new PageError("trang chuyển hướng quá nhiều lần");
}

/**
 * Tải một tài nguyên công khai (ảnh, CSS, phông chữ) với cùng các chốt chặn địa chỉ nội bộ như khi đọc trang.
 * Ném lỗi nếu địa chỉ không được phép, quá lớn hoặc máy chủ kia không trả 2xx.
 */
async function fetchPublicResource(address, { maxBytes, signal } = {}) {
  let url = new URL(address);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    checkUrl(url);
    const response = await sendRequest(url, signal);
    const status = response.statusCode;

    if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
      response.destroy();
      url = new URL(response.headers.location, url);
      continue;
    }
    if (status < 200 || status >= 300) {
      response.destroy();
      throw new PageError(statusReason(status));
    }

    const { buffer, truncated } = await readBody(response, maxBytes);
    if (truncated) throw new PageError("tài nguyên quá lớn");
    return { body: buffer, contentType: String(response.headers["content-type"] || "") };
  }

  throw new PageError("trang chuyển hướng quá nhiều lần");
}

const cache = new Map();

/** Cắt trang theo độ dài nơi gọi cần. */
const limitPage = (page, maxChars) =>
  page.text.length > maxChars ? { ...page, text: page.text.slice(0, maxChars), truncated: true } : page;

/**
 * Đọc một trang. Không ném lỗi: trả về `{ ok: true, url, title, text, truncated, pdf? }`
 * hoặc `{ ok: false, url, reason, internal }`.
 */
async function readWebPage(address, { maxChars = MAX_PAGE_CHARS } = {}) {
  const cached = cache.get(address);
  if (cached && Date.now() - cached.at < CACHE_MS) return limitPage(cached.page, maxChars);

  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    const page = { ok: true, url: address, ...(await loadPage(address, signal)) };
    // PDF không lưu tạm để khỏi giữ tệp lớn trong bộ nhớ
    if (!page.pdf) {
      if (cache.size >= CACHE_ENTRIES) cache.delete(cache.keys().next().value);
      cache.set(address, { at: Date.now(), page });
    }
    return limitPage(page, maxChars);
  } catch (error) {
    if (!(error instanceof PageError)) console.warn(`Read web page failed (${address}):`, error.message);
    return {
      ok: false,
      url: address,
      reason:
        error instanceof PageError
          ? error.reason
          : signal.aborted
            ? "trang phản hồi quá lâu"
            : networkReason(error),
      internal: Boolean(error.internal),
    };
  }
}

const count = (text, char) => text.split(char).length - 1;

/** Các đường link http/https trong một đoạn chữ, đã bỏ dấu câu dính ở cuối. */
function extractUrls(text) {
  const matches = String(text || "").match(/https?:\/\/[^\s<>"'`|\\^{}]+/gi) || [];
  const urls = [];
  for (let url of matches) {
    for (;;) {
      const last = url.slice(-1);
      const unbalanced =
        (last === ")" && count(url, "(") < count(url, ")")) ||
        (last === "]" && count(url, "[") < count(url, "]"));
      if (!unbalanced && !/[.,;:!?…。，、！？*'’”»]/.test(last)) break;
      url = url.slice(0, -1);
    }
    try {
      const href = new URL(url).href;
      if (!urls.includes(href)) urls.push(href);
    } catch {
      /* không phải đường link hợp lệ */
    }
  }
  return urls;
}

module.exports = { extractUrls, readWebPage, extractPage, isPrivateAddress, fetchPublicResource };
