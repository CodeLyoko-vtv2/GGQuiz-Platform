/**
 * Quảng cáo chen giữa: `await showInterstitial(vị_trí)` rồi mới làm việc tiếp theo.
 * Trả về true khi được đi tiếp (đã đóng quảng cáo, hoặc không có quảng cáo), false khi người dùng
 * rời trang trong lúc quảng cáo đang mở. components: ads/AdHost.jsx.
 */
import { requestAd, markAdShown } from "./adService";

let current = null; // { ad, placement, path, resolve }
let pending = null; // lời gọi đang chờ, để bấm hai lần không mở hai quảng cáo
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());

export const subscribeInterstitial = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getInterstitial = () => current;

export function closeInterstitial(proceed) {
  if (!current) return;
  const { resolve } = current;
  current = null;
  markAdShown();
  emit();
  resolve(proceed);
}

export function showInterstitial(placement) {
  pending ||= (async () => {
    const path = window.location.pathname;
    const ad = await requestAd(placement);
    if (!ad) return true;
    return new Promise((resolve) => {
      current = { ad, placement, path, resolve };
      emit();
    });
  })().finally(() => {
    pending = null;
  });
  return pending;
}
