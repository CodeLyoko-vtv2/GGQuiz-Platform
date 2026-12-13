/** Múi giờ người dùng đang xem: tự động theo thiết bị, hoặc chọn tay (lưu trong trình duyệt). */
import { isValidTimeZone } from "./zonedTime";

const STORAGE_KEY = "gg_time_zone";
const CHANGE_EVENT = "ggquiz:timezone-changed";
export const DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";

// Một số trình duyệt vẫn trả về tên cũ của múi giờ
const ALIASES = {
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Europe/Kiev": "Europe/Kyiv",
};

/** Đổi tên cũ của múi giờ sang tên đang dùng. */
export const canonicalTimeZone = (zone) => ALIASES[zone] || zone;

export function deviceTimeZone() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!zone || !isValidTimeZone(zone)) return DEFAULT_TIME_ZONE;
  return canonicalTimeZone(zone);
}

/** Múi giờ đã chọn tay; "" nghĩa là tự động theo thiết bị. */
export function manualTimeZone() {
  const zone = localStorage.getItem(STORAGE_KEY) || "";
  return zone && isValidTimeZone(zone) ? zone : "";
}

export function activeTimeZone() {
  return manualTimeZone() || deviceTimeZone();
}

export function setManualTimeZone(zone) {
  if (zone) localStorage.setItem(STORAGE_KEY, zone);
  else localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

/** Gọi `onChange` khi lựa chọn đổi, ở tab này hoặc tab khác. */
export function subscribeTimeZone(onChange) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
