/**
 * Đa ngôn ngữ kiểu gettext giống web: khóa là câu tiếng Việt gốc.
 *   t("Đăng nhập")                  -> "Log in"
 *   t("Đã lưu {noun}", { noun }) -> chèn tham số; { one, other } chọn theo `count`
 * Từ điển en/zh/ko/ja = từ điển của web (ggquiz-web/src/i18n/messages) gộp với câu riêng của mobile
 * (src/i18n/messages). Câu thiếu bản dịch hiện tiếng Việt. `npm run i18n:check` báo câu thiếu.
 */
import { useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, findLocale, type LocaleCode } from "./locales";
import mobileMessages from "./messages";

type Messages = Record<string, string | { one?: string; other: string }>;

const PLACEHOLDER = /\{(\w+)\}/g;
const listeners = new Set<() => void>();
const loaded = new Map<LocaleCode, Messages>();

let current: { code: LocaleCode; intl: string; messages: Messages } = { code: DEFAULT_LOCALE, intl: "vi-VN", messages: {} };
let requested: LocaleCode = DEFAULT_LOCALE;

export const getLocale = () => current.code;
export const intlLocale = () => current.intl;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Gọi trong component gốc để đổi ngôn ngữ vẽ lại toàn bộ cây. */
export const useLocale = () => useSyncExternalStore(subscribe, getLocale, getLocale);

async function loadMessages(code: LocaleCode): Promise<Messages> {
  const locale = findLocale(code);
  if (!locale.load) return {};
  if (!loaded.has(code)) loaded.set(code, { ...(await locale.load()), ...(mobileMessages[code] ?? {}) });
  return loaded.get(code) as Messages;
}

/** Tải từ điển rồi mới đổi nên giao diện không nhấp nháy qua tiếng Việt. */
export async function setLocale(code: string): Promise<void> {
  const locale = findLocale(code);
  requested = locale.code;
  const messages = await loadMessages(locale.code);
  if (requested !== locale.code || current.code === locale.code) return;
  current = { code: locale.code, intl: locale.intl, messages };
  listeners.forEach((listener) => listener());
}

function pluralOf(forms: { one?: string; other: string }, count: unknown): string {
  const rule = new Intl.PluralRules(current.intl).select(Number(count));
  return (forms as Record<string, string>)[rule] ?? forms.other;
}

export function t(source: string, params?: Record<string, string | number>): string {
  let message: string | { one?: string; other: string } = current.messages[source] ?? source.split("##")[0];
  if (typeof message === "object") {
    const count = params?.count ?? Object.values(params ?? {}).find((value) => typeof value === "number");
    message = pluralOf(message, count);
  }
  if (!params) return message;
  return message.replace(PLACEHOLDER, (whole, key: string) => (Object.hasOwn(params, key) ? String(params[key]) : whole));
}

/** Đánh dấu câu ở cấp module; nơi hiển thị gọi t(giá_trị). */
export const msg = (source: string) => source;
