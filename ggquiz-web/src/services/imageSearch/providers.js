// Các nguồn ảnh không cần khóa API, gọi thẳng từ trình duyệt (đều cho phép CORS). Mỗi nguồn là một hàm
// `(query, { mode, perPage, signal }) => Promise<[{ id, url, thumb, alt, source }]>`; thêm nguồn mới chỉ cần thêm
// một mục vào PROVIDERS và khai báo nó trong SOURCES (domain/imageSearch.js).

const https = (value) => String(value || "").trim().replace(/^\/\//, "https://").replace(/^http:\/\//, "https://");

async function getJson(url, signal) {
  const response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/* ---------- Openverse (ảnh và tranh giấy phép mở) ---------- */

const OPENVERSE_CATEGORY = { photo: "photograph", illustration: "illustration", art: "digitized_artwork" };

async function openverse(query, { mode = "photo", perPage = 12, signal } = {}) {
  const url = new URL("https://api.openverse.org/v1/images/");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", String(Math.min(perPage, 20)));
  url.searchParams.set("mature", "false");
  if (OPENVERSE_CATEGORY[mode]) url.searchParams.set("category", OPENVERSE_CATEGORY[mode]);
  const data = await getJson(url, signal);
  return (Array.isArray(data.results) ? data.results : [])
    .map((item) => ({
      id: `openverse-${item.id}`,
      url: https(item.url),
      thumb: https(item.thumbnail || item.url),
      alt: item.title || query,
      source: "Openverse",
    }))
    .filter((item) => item.url);
}

/* ---------- Wikimedia Commons ---------- */

const WIKIMEDIA_TYPE = { photo: "bitmap", drawing: "drawing" };

async function wikimedia(query, { mode = "photo", perPage = 12, signal } = {}) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  const params = {
    action: "query",
    format: "json",
    origin: "*",
    generator: "search",
    gsrsearch: `filetype:${WIKIMEDIA_TYPE[mode] || "bitmap"} ${query}`,
    gsrnamespace: "6",
    gsrlimit: String(Math.min(perPage, 20)),
    prop: "imageinfo",
    iiprop: "url|mime",
    iiurlwidth: "640",
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const data = await getJson(url, signal);
  const pages = Object.values(data.query?.pages || {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info || !/^image\/(?:jpeg|png|gif|webp|svg\+xml)$/.test(info.mime || "")) return null;
      // Ảnh SVG dùng bản PNG đã dựng sẵn; ảnh lớn dùng bản thu nhỏ 640px cho nhẹ
      const url = https(info.thumburl || info.url);
      return {
        id: `wikimedia-${page.pageid}`,
        url,
        thumb: url,
        alt: String(page.title || "").replace(/^File:|\.[a-z]+$/gi, "") || query,
        source: "Wikimedia Commons",
      };
    })
    .filter(Boolean);
}

/* ---------- Iconify (biểu tượng) ---------- */

// Bộ biểu tượng nhiều màu, hợp làm hình minh họa cho thẻ
const COLOR_SETS = "fluent-emoji-flat,noto,twemoji,openmoji,streamline-emojis,flat-color-icons,emojione,fxemoji,logos,skill-icons";

async function iconify(query, { mode = "color", perPage = 12, signal } = {}) {
  const url = new URL("https://api.iconify.design/search");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(Math.max(32, perPage)));
  if (mode === "color") url.searchParams.set("prefixes", COLOR_SETS);
  const data = await getJson(url, signal);
  return (Array.isArray(data.icons) ? data.icons : []).slice(0, perPage).map((name) => {
    const [prefix, icon] = String(name).split(":");
    // Biểu tượng một màu vẽ bằng currentColor: tô sẵn màu mực đậm để hiện được trên nền sáng của thẻ
    const color = mode === "mono" ? "&color=%231f2937" : "";
    const address = `https://api.iconify.design/${prefix}/${icon}.svg?height=256${color}`;
    return { id: `iconify-${name}`, url: address, thumb: address, alt: icon.replace(/-/g, " "), source: "Iconify" };
  });
}

export const PROVIDERS = { openverse, wikimedia, iconify };
