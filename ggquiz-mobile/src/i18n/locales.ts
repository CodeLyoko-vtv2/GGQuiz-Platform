// Cùng danh sách ngôn ngữ với web (ggquiz-web/src/i18n/locales.js) và backend SUPPORTED_LANGUAGES.
// Từ điển của web nạp bằng require() (đánh giá lười, chỉ chạy khi chọn ngôn ngữ đó) thay vì import():
// import() tới tệp ngoài thư mục dự án làm Metro web sinh sai đường dẫn khối tải thêm.
/* eslint-disable @typescript-eslint/no-require-imports -- require() lười có chủ ý, xem chú thích trên */
export type LocaleCode = "vi" | "en" | "zh" | "ko" | "ja";

type Messages = Record<string, string | { one?: string; other: string }>;

export const LOCALES: { code: LocaleCode; intl: string; native: string; load: (() => Promise<Messages>) | null }[] = [
  { code: "vi", intl: "vi-VN", native: "Tiếng Việt", load: null },
  { code: "en", intl: "en-US", native: "English", load: () => Promise.resolve(require("../../../ggquiz-web/src/i18n/messages/en.js").default as Messages) },
  { code: "zh", intl: "zh-CN", native: "中文", load: () => Promise.resolve(require("../../../ggquiz-web/src/i18n/messages/zh.js").default as Messages) },
  { code: "ko", intl: "ko-KR", native: "한국어", load: () => Promise.resolve(require("../../../ggquiz-web/src/i18n/messages/ko.js").default as Messages) },
  { code: "ja", intl: "ja-JP", native: "日本語", load: () => Promise.resolve(require("../../../ggquiz-web/src/i18n/messages/ja.js").default as Messages) },
];

export const DEFAULT_LOCALE: LocaleCode = "vi";

export const findLocale = (code: string) => LOCALES.find((item) => item.code === code) ?? LOCALES[0];

/** Mã ngôn ngữ của thiết bị nếu app hỗ trợ, ngược lại tiếng Việt. */
export function supportedLocaleOf(deviceCode: string | null | undefined): LocaleCode {
  const short = String(deviceCode || "").toLowerCase().split(/[-_]/)[0];
  return (LOCALES.find((item) => item.code === short)?.code ?? DEFAULT_LOCALE) as LocaleCode;
}
