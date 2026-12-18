import { getLocale, intlLocale, t } from "../i18n";

// Tiếng Việt dùng tên ghi ở đây; ngôn ngữ giao diện khác lấy tên từ Intl
function displayName(code, vietnameseName) {
  if (getLocale() === "vi") return vietnameseName;
  const locale = intlLocale();
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(code);
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

const language = (code, vietnameseName) => ({
  code,
  vietnameseName,
  get name() {
    return displayName(code, vietnameseName);
  },
});

export const DETECT_LANG = {
  code: "auto",
  get name() {
    return t("Phát hiện ngôn ngữ");
  },
};

export const POPULAR_LANGUAGES = [
  language("en", "Tiếng Anh"),
  language("vi", "Tiếng Việt"),
  language("ko", "Tiếng Hàn"),
  language("ja", "Tiếng Nhật"),
  language("zh", "Tiếng Trung"),
  language("fr", "Tiếng Pháp"),
  language("es", "Tiếng Tây Ban Nha"),
  language("de", "Tiếng Đức"),
];

export const ALL_LANGUAGES = [
  language("en", "Tiếng Anh"),
  language("vi", "Tiếng Việt"),
  language("ko", "Tiếng Hàn"),
  language("ja", "Tiếng Nhật"),
  language("zh", "Tiếng Trung"),
  language("fr", "Tiếng Pháp"),
  language("es", "Tiếng Tây Ban Nha"),
  language("de", "Tiếng Đức"),
  language("pt", "Tiếng Bồ Đào Nha"),
  language("it", "Tiếng Ý"),
  language("ru", "Tiếng Nga"),
  language("ar", "Tiếng Ả Rập"),
  language("hi", "Tiếng Hindi"),
  language("th", "Tiếng Thái"),
  language("id", "Tiếng Indonesia"),
  language("ms", "Tiếng Mã Lai"),
  language("tl", "Tiếng Filipino"),
  language("nl", "Tiếng Hà Lan"),
  language("pl", "Tiếng Ba Lan"),
  language("tr", "Tiếng Thổ Nhĩ Kỳ"),
  language("uk", "Tiếng Ukraina"),
  language("sv", "Tiếng Thụy Điển"),
  language("no", "Tiếng Na Uy"),
  language("da", "Tiếng Đan Mạch"),
  language("fi", "Tiếng Phần Lan"),
  language("cs", "Tiếng Séc"),
  language("el", "Tiếng Hy Lạp"),
  language("he", "Tiếng Do Thái"),
  language("ro", "Tiếng Romania"),
  language("hu", "Tiếng Hungary"),
].sort((a, b) => a.vietnameseName.localeCompare(b.vietnameseName, "vi"));

/** Sắp theo tên đang hiển thị. */
export const sortByName = (list) =>
  [...list].sort((a, b) => a.name.localeCompare(b.name, intlLocale()));

/** Tên tiếng Việt, dùng cho nội dung gửi cho Siêu thú hộ mệnh (không đổi theo giao diện). */
export const vietnameseLanguageName = (code) =>
  ALL_LANGUAGES.find((item) => item.code === code)?.vietnameseName || code;

// Mã đầy đủ (vi -> vi-VN) cho bộ đọc và bộ nhận diện giọng nói
export const LOCALES = {
  vi: "vi-VN", en: "en-US", ko: "ko-KR", ja: "ja-JP", zh: "zh-CN", fr: "fr-FR", es: "es-ES", de: "de-DE",
  pt: "pt-BR", it: "it-IT", ru: "ru-RU", ar: "ar-SA", hi: "hi-IN", th: "th-TH", id: "id-ID", ms: "ms-MY",
  tl: "fil-PH", nl: "nl-NL", pl: "pl-PL", tr: "tr-TR", uk: "uk-UA", sv: "sv-SE", no: "nb-NO", da: "da-DK",
  fi: "fi-FI", cs: "cs-CZ", el: "el-GR", he: "he-IL", ro: "ro-RO", hu: "hu-HU",
};

/** "auto" hoặc mã đã đủ vùng (en-GB) thì giữ nguyên. */
export const speechLocale = (lang) => LOCALES[lang] || lang || "auto";

export function getLanguageLabel(code, { placeholder = t("CHỌN NGÔN NGỮ"), allowDetect = false } = {}) {
  if (!code) return placeholder;
  if (code === DETECT_LANG.code) {
    return allowDetect || code === "auto" ? DETECT_LANG.name : placeholder;
  }
  const found =
    ALL_LANGUAGES.find((lang) => lang.code === code) ||
    POPULAR_LANGUAGES.find((lang) => lang.code === code);
  return found?.name || placeholder;
}

/** Map mã locale trình duyệt (vi-VN, en-US...) -> mã ngôn ngữ trong danh sách app */
export function resolveBrowserLanguage(fallback = "vi") {
  if (typeof navigator === "undefined") return fallback;

  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter(Boolean);

  const supported = new Set(ALL_LANGUAGES.map((lang) => lang.code));

  for (const locale of candidates) {
    const lower = String(locale).toLowerCase();
    const base = lower.split("-")[0];

    // zh-CN / zh-TW -> zh
    if (base === "zh" && supported.has("zh")) return "zh";
    if (supported.has(base)) return base;
  }

  return supported.has(fallback) ? fallback : "en";
}
