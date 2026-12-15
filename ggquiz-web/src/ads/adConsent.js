// Đồng ý cookie quảng cáo: "all" (được cá nhân hóa) | "essential" (chỉ quảng cáo không cá nhân hóa) | null (chưa chọn).
// Lưu trong localStorage; banner đồng ý (ads/AdConsentBanner.jsx) hiện đến khi người dùng chọn.
const KEY = "gg_ad_consent";
const listeners = new Set();

export function readAdConsent() {
  try {
    const value = localStorage.getItem(KEY);
    return value === "all" || value === "essential" ? value : null;
  } catch {
    return null;
  }
}

export function setAdConsent(value) {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Không lưu được thì lựa chọn chỉ giữ trong phiên này
  }
  listeners.forEach((listener) => listener());
}

export function subscribeAdConsent(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Quảng cáo có được cá nhân hóa không (chưa chọn thì coi như không). */
export const isPersonalizedAllowed = () => readAdConsent() === "all";
