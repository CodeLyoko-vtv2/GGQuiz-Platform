// Dựng PDF bản dịch tài liệu bằng Chrome của Puppeteer (đủ phông chữ cho mọi ngôn ngữ đích).
const RTL_LANGS = new Set(["ar", "he", "fa", "ur"]);

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function buildHtml({ title, text, lang }) {
  const code = /^[a-z]{2,3}$/.test(lang) ? lang : "vi";
  const paragraphs = String(text)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => `<p dir="auto">${escapeHtml(line) || "<br>"}</p>`)
    .join("");

  return `<!DOCTYPE html>
<html lang="${code}" dir="${RTL_LANGS.has(code) ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>
  body { margin: 0; color: #111; font: 12pt/1.55 "Segoe UI", "Noto Sans", Arial, sans-serif; }
  p { margin: 0 0 6pt; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
</head>
<body>${paragraphs}</body>
</html>`;
}

async function renderTranslatedPdf({ title, text, lang }) {
  const puppeteer = require("puppeteer");
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });
  try {
    const page = await browser.newPage();
    // Nội dung do người dùng tải lên: chỉ là chữ, không cần script
    await page.setJavaScriptEnabled(false);
    await page.setContent(buildHtml({ title, text, lang }), { waitUntil: "load" });
    const pdf = await page.pdf({
      format: "A4",
      margin: { top: "18mm", bottom: "18mm", left: "16mm", right: "16mm" },
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="width:100%;font-size:8px;text-align:center;color:#888"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      timeout: 60000,
    });
    // Puppeteer trả Uint8Array; Express cần Buffer mới gửi đúng dạng nhị phân
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

module.exports = { renderTranslatedPdf };
