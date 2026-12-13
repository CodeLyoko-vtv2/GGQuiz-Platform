/**
 * Đa ngôn ngữ kiểu gettext: khóa chính là câu tiếng Việt gốc.
 *
 *   t("Lưu")                          -> "Save"
 *   t("Đã lưu {noun}", { noun })      -> chèn tham số; tham số là phần tử React thì trả về mảng
 *   t("Mở##trạng thái")               -> phần sau "##" chỉ để phân biệt nghĩa, tiếng Việt hiện "Mở"
 *
 * Bản dịch thiếu thì hiện tiếng Việt. Câu có số lượng có thể khai báo
 * `{ one: "{count} card", other: "{count} cards" }`, chọn theo tham số `count`.
 *
 * Gọi `t` lúc render (hoặc lúc xử lý sự kiện), không gọi ở cấp module: hằng số cấp module
 * dùng getter (`get label() { return t("..."); }`) để đổi ngôn ngữ là đổi theo.
 * `App` gọi `useLocale()` nên đổi ngôn ngữ sẽ vẽ lại toàn bộ cây mà không dựng lại.
 */
import { createElement, Fragment, isValidElement, useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, findLocale } from "./locales";

const PLACEHOLDER = /\{(\w+)\}/g;
const listeners = new Set();
const loaded = new Map();

let current = { locale: findLocale(DEFAULT_LOCALE), messages: {} };
let requested = DEFAULT_LOCALE;

export const getLocale = () => current.locale.code;

/** Mã BCP 47 cho `Intl` và `toLocale*String`. */
export const intlLocale = () => current.locale.intl;

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLocale() {
  return useSyncExternalStore(subscribe, getLocale);
}

async function loadMessages(locale) {
  if (!locale.load) return {};
  if (!loaded.has(locale.code)) loaded.set(locale.code, (await locale.load()).default);
  return loaded.get(locale.code);
}

/** Tải từ điển rồi mới đổi, nên giao diện không nhấp nháy qua tiếng Việt. */
export async function setLocale(code) {
  const locale = findLocale(code);
  requested = locale.code;
  const messages = await loadMessages(locale);
  // Người dùng đã chọn ngôn ngữ khác trong lúc chờ tải
  if (requested !== locale.code) return;
  document.documentElement.lang = locale.intl;
  if (current.locale.code === locale.code) return;
  current = { locale, messages };
  listeners.forEach((listener) => listener());
}

function pluralForm(forms, count) {
  const rule = new Intl.PluralRules(intlLocale()).select(Number(count));
  return forms[rule] ?? forms.other;
}

function fill(template, params) {
  const parts = template.split(PLACEHOLDER);
  if (parts.length === 1) return template;
  const filled = parts.map((part, index) => {
    if (index % 2 === 0) return part;
    return Object.hasOwn(params, part) ? params[part] : `{${part}}`;
  });
  if (!filled.some(isValidElement)) return filled.join("");
  return filled.map((part, index) => createElement(Fragment, { key: index }, part));
}

/** Số dùng để chọn dạng số ít / số nhiều: `count`, không có thì tham số kiểu số đầu tiên. */
function countOf(params) {
  return params?.count ?? Object.values(params ?? {}).find((value) => typeof value === "number");
}

export function t(source, params) {
  if (typeof source !== "string") return source;
  let message = current.messages[source] ?? source.split("##")[0];
  if (typeof message === "object") message = pluralForm(message, countOf(params));
  return params ? fill(message, params) : message;
}

/** Đánh dấu một câu cần dịch khai báo ở cấp module; nơi hiển thị gọi `t(giá_trị)`. */
export const msg = (source) => source;
