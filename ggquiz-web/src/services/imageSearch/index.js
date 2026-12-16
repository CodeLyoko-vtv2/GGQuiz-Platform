// Tìm ảnh cho thẻ từ nhiều nguồn miễn phí cùng lúc (thay Pixabay): gọi song song các nguồn hợp với kiểu ảnh,
// trộn xen kẽ, nhớ tạm kết quả trong phiên. Một nguồn lỗi thì vẫn dùng các nguồn còn lại; chỉ báo lỗi khi tất cả
// đều lỗi. Luật thuần ở domain/imageSearch.js.
import api from "../../api/client";
import { interleave, readImageLink, sourcesFor } from "../../domain/imageSearch";
import { t } from "../../i18n";
import { PROVIDERS } from "./providers";

const CACHE_PREFIX = "gg_img_search_v2:";
const CACHE_TTL_MS = 30 * 60 * 1000;
const memory = new Map();

function readCache(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    const saved = JSON.parse(sessionStorage.getItem(CACHE_PREFIX + key) || "null");
    if (!saved || saved.expiresAt < Date.now()) return null;
    memory.set(key, saved.images);
    return saved.images;
  } catch {
    return null;
  }
}

function writeCache(key, images) {
  memory.set(key, images);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ expiresAt: Date.now() + CACHE_TTL_MS, images }));
  } catch {
    // Bộ nhớ phiên đầy: chỉ mất bộ nhớ tạm
  }
}

/**
 * Ảnh cho `query` theo `style` ("all" | "illustration" | "photo" | "icon").
 * Trả về [{ id, url, thumb, alt, source }].
 */
export async function searchImages(query, { style = "all", perPage = 12, limit = 24, signal } = {}) {
  const q = String(query || "").trim();
  if (!q) return [];
  const key = `${style}|${q.toLowerCase()}|${limit}`;
  const cached = readCache(key);
  if (cached) return cached;

  const sources = sourcesFor(style);
  const settled = await Promise.allSettled(
    sources.map(({ provider, mode }) => PROVIDERS[provider](q, { mode, perPage, signal }))
  );
  if (signal?.aborted) return [];
  const lists = settled.map((result) => (result.status === "fulfilled" ? result.value : []));
  if (settled.every((result) => result.status === "rejected")) {
    throw new Error(t("Không kết nối được kho ảnh. Hãy kiểm tra mạng rồi thử lại, hoặc dán link / tải ảnh lên."));
  }
  const images = interleave(lists, limit);
  if (images.length) writeCache(key, images);
  return images;
}

/**
 * Link dán vào ô ảnh: link ảnh trực tiếp dùng luôn; link trang (Pinterest, bài viết...) nhờ máy chủ lấy ảnh đại diện.
 * Trả về địa chỉ ảnh, hoặc ném lỗi có lời báo.
 */
export async function resolvePastedImage(text) {
  const link = readImageLink(text);
  if (link.kind === "invalid") throw new Error(t("Đường link không hợp lệ. Hãy dán link bắt đầu bằng http hoặc https."));
  if (link.kind !== "page") return link.url;
  const { data } = await api.get("/images/resolve", { params: { url: link.url }, skipAuthHandler: true });
  if (!data?.url) throw new Error(t("Trang này không có ảnh đại diện để lấy."));
  return data.url;
}
