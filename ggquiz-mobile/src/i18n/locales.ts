// Cùng danh sách ngôn ngữ với web (ggquiz ggquiz-web/src/i18n/locales.js) và backend SUPPORTED_LANGUAGES.
export type LocaleCode = "vi" | "en" | "zh" | "ko" | "ja";

type Messages = Record<string, string | { one?: string; other: string }>;

export const LOCALES: { code: LocaleCode; intl: string; native: string; load: (() => Promise<Messages>) | null }[] = [
  { code: "vi", intl: "vi-VN", native: "Tiếng Việt", load: null },
  { code: "en", intl: "en-US", native: "English", load: () => import("@web/i18n/messages/en.js").then((m) => m.default) },
  { code: "zh", intl: "zh-CN", native: "中文", load: () => import("@web/i18n/messages/zh.js").then((m) => m.default) },
  { code: "ko", intl: "ko-KR", native: "한국어", load: () => import("@web/i18n/messages/ko.js").then((m) => m.default) },
  { code: "ja", intl: "ja-JP", native: "日本語", load: () => import("@web/i18n/messages/ja.js").then((m) => m.default) },
];

export const DEFAULT_LOCALE: LocaleCode = "vi";

export const findLocale = (code: string) => LOCALES.find((item) => item.code === code) ?? LOCALES[0];

/** Mã ngôn ngữ của thiết bị nếu app hỗ trợ, ngược lại tiếng Việt. */
export function supportedLocaleOf(deviceCode: string | null | undefined): LocaleCode {
  const short = String(deviceCode || "").toLowerCase().split(/[-_]/)[0];
  return (LOCALES.find((item) => item.code === short)?.code ?? DEFAULT_LOCALE) as LocaleCode;
}
