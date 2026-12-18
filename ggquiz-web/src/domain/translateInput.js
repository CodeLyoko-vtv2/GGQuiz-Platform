// Kiểm tra đầu vào của "Bánh mì chuyển ngữ" (ảnh, địa chỉ web) và dựng đường dẫn Google Dịch.
// Hàm thuần túy, không import i18n (kiểm thử: test/editorHelpers.test.js).

const IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

// Kéo thả và dán không đi qua `accept` nên phải kiểm tra lại ở đây
export function isSupportedImage(file) {
  const type = String(file?.type || "").toLowerCase();
  return type ? IMAGE_TYPES.has(type) : /\.(jpe?g|png|webp)$/i.test(file?.name || "");
}

export function normalizeTranslateSuggestions(payload) {
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.suggestions)
      ? payload.suggestions
      : [];
  return list
    .map((item) => {
      if (typeof item === "string") {
        return { text: item.trim(), translation: "" };
      }
      const text = String(item?.text || item?.word || "").trim();
      const translation = String(item?.translation || item?.meaning || "").trim();
      return text ? { text, translation } : null;
    })
    .filter(Boolean)
    .slice(0, 6);
}

/** Địa chỉ web hợp lệ (tự thêm https:// khi chỉ gõ tên miền), nếu không thì chuỗi rỗng. */
export function toWebUrl(value) {
  const raw = String(value || "").trim();
  if (!raw || /\s/.test(raw)) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") && !url.username
      ? url.href
      : "";
  } catch {
    return "";
  }
}

// Google Dịch dùng mã khác ở vài ngôn ngữ
const GOOGLE_LANG_CODES = { zh: "zh-CN", he: "iw" };

/** Đường dẫn mở `url` đã được Google Dịch dịch theo cặp ngôn ngữ đang chọn. */
export function googleTranslatePageUrl(url, sourceLang, targetLang) {
  const params = new URLSearchParams({
    sl: GOOGLE_LANG_CODES[sourceLang] || sourceLang,
    tl: GOOGLE_LANG_CODES[targetLang] || targetLang,
    hl: "vi",
    u: url,
  });
  return `https://translate.google.com/translate?${params}`;
}
