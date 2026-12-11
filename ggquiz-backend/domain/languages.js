// Tên tiếng Việt của các mã ngôn ngữ, dùng chung cho dịch, gợi ý và thẻ ghi nhớ
const LANG_NAMES = {
  en: "Tiếng Anh",
  vi: "Tiếng Việt",
  ko: "Tiếng Hàn",
  ja: "Tiếng Nhật",
  zh: "Tiếng Trung",
  fr: "Tiếng Pháp",
  es: "Tiếng Tây Ban Nha",
  de: "Tiếng Đức",
  pt: "Tiếng Bồ Đào Nha",
  it: "Tiếng Ý",
  ru: "Tiếng Nga",
  ar: "Tiếng Ả Rập",
  hi: "Tiếng Hindi",
  th: "Tiếng Thái",
  id: "Tiếng Indonesia",
  ms: "Tiếng Mã Lai",
  tl: "Tiếng Filipino",
  nl: "Tiếng Hà Lan",
  pl: "Tiếng Ba Lan",
  tr: "Tiếng Thổ Nhĩ Kỳ",
  uk: "Tiếng Ukraina",
  sv: "Tiếng Thụy Điển",
  no: "Tiếng Na Uy",
  da: "Tiếng Đan Mạch",
  fi: "Tiếng Phần Lan",
  cs: "Tiếng Séc",
  el: "Tiếng Hy Lạp",
  he: "Tiếng Do Thái",
  ro: "Tiếng Romania",
  hu: "Tiếng Hungary",
};

const languageName = (code) => LANG_NAMES[String(code || "").split("-")[0]] || code;

module.exports = { LANG_NAMES, languageName };
