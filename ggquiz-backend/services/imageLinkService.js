// Dán link ngoài vào ô ảnh của thẻ: link ảnh trực tiếp giữ nguyên; link trang (Pinterest, bài báo...) thì lấy ảnh
// đại diện của trang (og:image / twitter:image). Tải qua webPage.fetchPublicResource nên địa chỉ nội bộ bị chặn.
const { HttpError } = require("./httpError");
const { fetchPublicResource, metaContent } = require("./webPage");

const MAX_PAGE_BYTES = 1.5 * 1024 * 1024;
const TIMEOUT_MS = 8000;

function readAddress(raw) {
  let url;
  try {
    url = new URL(String(raw || "").trim());
  } catch {
    throw new HttpError(400, "Đường link không hợp lệ");
  }
  if (!["http:", "https:"].includes(url.protocol)) throw new HttpError(400, "Chỉ nhận link http hoặc https");
  return url;
}

async function resolveImageLink(raw) {
  const url = readAddress(raw);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const { body, contentType } = await fetchPublicResource(url.href, { maxBytes: MAX_PAGE_BYTES, signal: controller.signal });
    if (contentType.startsWith("image/")) return { url: url.href, kind: "image" };
    const html = body.toString("utf8");
    const found = ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]
      .map((key) => metaContent(html, key))
      .find(Boolean);
    if (!found) throw new HttpError(422, "Trang này không có ảnh đại diện. Hãy bấm chuột phải vào ảnh, chọn \"Sao chép địa chỉ hình ảnh\" rồi dán lại.");
    const image = new URL(found, url);
    if (!["http:", "https:"].includes(image.protocol)) throw new HttpError(422, "Ảnh của trang không dùng được");
    return { url: image.href.replace(/^http:/, "https:"), kind: "page" };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(422, "Không đọc được ảnh từ đường link này. Hãy thử link ảnh trực tiếp.");
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { resolveImageLink };
