// Đồng ý cookie quảng cáo: "all" (được cá nhân hóa) | "essential" (chỉ quảng cáo không cá nhân hóa) | null (chưa chọn).
// Lưu trong localStorage và trên tài khoản (User.adConsent, đồng bộ bởi ads/useAdConsent.js). Lựa chọn mà máy
// chủ chưa xác nhận được đánh dấu "pending" và thắng giá trị của tài khoản, giống cài đặt giao diện.
// Banner (ads/AdConsentBanner.jsx) hiện khi chưa chọn, hoặc khi người dùng bấm "Thay đổi lựa chọn cookie".
import { t } from "../i18n";

const KEY = "gg_ad_consent";
const PENDING_KEY = "gg_ad_consent_pending";
export const AD_CONSENTS = ["all", "essential"];

/** Tên hiển thị của một lựa chọn. */
export const consentLabel = (value) => (value === "all" ? t("Đồng ý tất cả") : t("Chỉ cookie cần thiết"));

const listeners = new Set();
let editing = false;

const notify = () => listeners.forEach((listener) => listener());
const valid = (value) => (AD_CONSENTS.includes(value) ? value : null);

export function readAdConsent() {
  try {
    return valid(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Lựa chọn trên máy này chưa được lưu lên tài khoản. */
export function isConsentPending() {
  try {
    return localStorage.getItem(PENDING_KEY) === "1";
  } catch {
    return false;
  }
}

/** Ghi lựa chọn trên máy. `pending`: còn phải gửi lên tài khoản (người dùng vừa chọn). */
export function setAdConsent(value, { pending = true } = {}) {
  if (!valid(value)) return;
  try {
    localStorage.setItem(KEY, value);
    if (pending) localStorage.setItem(PENDING_KEY, "1");
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    // Không lưu được thì lựa chọn chỉ giữ trong phiên này
  }
  notify();
}

/** Máy chủ đã lưu lựa chọn: thôi đánh dấu chờ. */
export function markConsentSaved() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // Lần đồng bộ sau sẽ thử lại
  }
}

export function subscribeAdConsent(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Mở lại banner để đổi lựa chọn (nút "Thay đổi lựa chọn cookie" ở chân trang và Cài đặt → Bảo mật). */
export function openConsentSettings() {
  editing = true;
  notify();
}

export function closeConsentSettings() {
  editing = false;
  notify();
}

export const isEditingConsent = () => editing;

/** Quảng cáo có được cá nhân hóa không (chưa chọn thì coi như không). */
export const isPersonalizedAllowed = () => readAdConsent() === "all";
