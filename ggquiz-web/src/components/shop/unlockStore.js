// Hộp "mở khóa tính năng" dùng chung: nơi bị khóa gọi openUnlock(mã tính năng).
let feature = "";
const listeners = new Set();

const set = (next) => {
  feature = next;
  listeners.forEach((listener) => listener());
};

export const openUnlock = (next) => set(next);
export const closeUnlock = () => set("");

/** Máy chủ từ chối vì tính năng còn khóa thì mở luôn hộp mở khóa. */
export function openIfLocked(error) {
  const data = error?.response?.data;
  if (data?.code === "FEATURE_LOCKED") set(data.feature);
}
export const unlockTarget = () => feature;
export const subscribeUnlock = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
