import { intlLocale } from "../i18n";

/** "14:05 12/12/2026"; không có hoặc sai định dạng thì "—". */
export function formatDateTime(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";
  const time = date.toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit" });
  return `${time} ${date.toLocaleDateString(intlLocale(), { day: "2-digit", month: "2-digit", year: "numeric" })}`;
}
