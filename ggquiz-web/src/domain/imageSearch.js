// Luật tìm ảnh cho thẻ (Image Provider Adapter, phần thuần): kiểu ảnh, nguồn nào phục vụ kiểu nào, trộn kết quả
// nhiều nguồn, đọc link dán vào, dựng địa chỉ ảnh AI và chọn ảnh tự động không trùng nhau. Không import gì
// (kiểm thử: test/imageSearch.test.js). Các bộ gọi mạng ở services/imageSearch/.

/** Kiểu ảnh của bộ lọc: Tất cả / Minh họa - Nghệ thuật / Ảnh thực tế / Biểu tượng. */
export const IMAGE_STYLES = ["all", "illustration", "photo", "icon"];

/**
 * Nguồn cho từng kiểu, theo thứ tự ưu tiên. Mỗi nguồn là { provider, mode } (mode do bộ gọi mạng hiểu).
 * Không cần khóa API: Openverse, Wikimedia Commons, Iconify.
 */
const SOURCES = {
  all: [
    { provider: "openverse", mode: "photo" },
    { provider: "openverse", mode: "illustration" },
    { provider: "wikimedia", mode: "photo" },
    { provider: "iconify", mode: "color" },
  ],
  illustration: [
    { provider: "openverse", mode: "illustration" },
    { provider: "wikimedia", mode: "drawing" },
    { provider: "openverse", mode: "art" },
  ],
  photo: [
    { provider: "openverse", mode: "photo" },
    { provider: "wikimedia", mode: "photo" },
  ],
  icon: [
    { provider: "iconify", mode: "color" },
    { provider: "iconify", mode: "mono" },
  ],
};

export const sourcesFor = (style) => SOURCES[style] || SOURCES.all;

/** Kiểu ảnh hợp lệ (mặc định "all"); "photo" / "illustration" / "icon" do AI gợi ý cũng nhận. */
export const readStyle = (value) => (IMAGE_STYLES.includes(value) ? value : "all");

/** Trộn kết quả nhiều nguồn xen kẽ (nguồn nào cũng có mặt ở đầu danh sách), bỏ ảnh trùng địa chỉ. */
export function interleave(lists, limit = 24) {
  const seen = new Set();
  const out = [];
  const queues = lists.map((list) => [...(Array.isArray(list) ? list : [])]);
  while (out.length < limit && queues.some((queue) => queue.length)) {
    for (const queue of queues) {
      const item = queue.shift();
      if (!item?.url || seen.has(item.url)) continue;
      seen.add(item.url);
      out.push(item);
      if (out.length >= limit) break;
    }
  }
  return out;
}

/* ---------- Link dán vào ---------- */

const IMAGE_EXT = /\.(?:png|jpe?g|gif|webp|avif|bmp|svg)(?:$|[?#])/i;
const PAGE_HOSTS = /(?:^|\.)(?:pinterest\.[a-z.]+|pin\.it)$/i;

/**
 * Link người dùng dán: { kind: "image" | "page" | "data" | "invalid", url }.
 * "page" (Pinterest, bài viết...) cần máy chủ đọc ảnh đại diện của trang (GET /api/images/resolve).
 */
export function readImageLink(text) {
  const value = String(text || "").trim();
  if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(value)) return { kind: "data", url: value };
  let url;
  try {
    url = new URL(value);
  } catch {
    return { kind: "invalid", url: "" };
  }
  if (!["http:", "https:"].includes(url.protocol)) return { kind: "invalid", url: "" };
  const href = url.href.replace(/^http:/, "https:");
  if (PAGE_HOSTS.test(url.hostname)) return { kind: "page", url: href };
  if (IMAGE_EXT.test(url.pathname) || /(?:^|\.)(?:i\.pinimg\.com|images\.unsplash\.com|upload\.wikimedia\.org)$/i.test(url.hostname)) {
    return { kind: "image", url: href };
  }
  return { kind: "page", url: href };
}

/* ---------- Ảnh vẽ bằng AI ---------- */

const AI_STYLE_HINT = {
  all: "clean educational illustration, soft colors",
  illustration: "flat vector illustration, clean shapes, soft colors",
  photo: "realistic photograph, natural light, sharp focus",
  icon: "single centered flat icon, simple shapes, plain white background",
};
export const AI_IMAGE_HOST = "https://image.pollinations.ai";

/** Đề bài vẽ: chủ đề của thẻ + phong cách, cấm chữ trong ảnh để thẻ không lộ đáp án. */
export function aiPrompt(subject, style = "all") {
  const topic = String(subject || "").replace(/\s+/g, " ").trim().slice(0, 160);
  return `${topic}, ${AI_STYLE_HINT[readStyle(style)]}, no text, no letters, no watermark`;
}

/** Địa chỉ ảnh AI (Pollinations, không cần khóa). Cùng `seed` thì cùng ảnh, đổi seed để vẽ lại. */
export function aiImageUrl(subject, { style = "all", seed = 1, size = 512 } = {}) {
  const params = new URLSearchParams({ width: String(size), height: String(size), nologo: "true", seed: String(seed) });
  return `${AI_IMAGE_HOST}/prompt/${encodeURIComponent(aiPrompt(subject, style))}?${params}`;
}

/* ---------- Chọn ảnh tự động cho bộ thẻ AI soạn ---------- */

const stripTag = (text) =>
  String(text || "")
    .replace(/^\s*\([^)]{1,12}\)\s*|\s*\([^)]{1,12}\)\s*$/g, "")
    .replace(/[/|].*$/, "")
    .trim();

/** Từ khóa tìm ảnh của một thẻ: `imageQuery` AI gợi ý, không có thì thuật ngữ (bỏ nhãn từ loại). */
export function autoQueryOf(card) {
  return String(card?.imageQuery || "").trim() || stripTag(card?.term).slice(0, 80);
}

/**
 * Chọn ảnh cho một thẻ trong danh sách kết quả: ảnh đầu tiên chưa dùng ở thẻ khác, để cả bộ không lặp ảnh.
 * `used`: Set địa chỉ đã dùng (được cập nhật). Trả về địa chỉ hoặc "".
 */
export function pickFresh(results, used) {
  const item = (Array.isArray(results) ? results : []).find((entry) => entry?.url && !used.has(entry.url));
  if (!item) return "";
  used.add(item.url);
  return item.url;
}
