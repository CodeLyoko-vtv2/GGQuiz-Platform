/**
 * Trạng thái hướng dẫn: mỗi lúc chỉ chạy một bộ. Bộ nào đã tự mở thì ghi vào localStorage để không tự mở lại;
 * nút "Hướng dẫn" vẫn mở được bất cứ lúc nào.
 */
import { useSyncExternalStore } from "react";

const SEEN_KEY = "gg_tours_seen";
const listeners = new Set();
// Giữ thêm trong bộ nhớ: trình duyệt chặn lưu thì ít nhất không mở lại trong phiên này
const seenHere = new Set();

let active = null;
// Trang xin mở hướng dẫn trong lúc bộ khác đang chạy: chạy tiếp nếu người dùng xem hết
let pending = null;

function readSeen() {
  try {
    const list = JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export const hasSeenTour = (id) => seenHere.has(id) || readSeen().includes(id);

function markSeen(id) {
  seenHere.add(id);
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...readSeen(), id])]));
  } catch {
    // Bỏ qua: đã nhớ trong bộ nhớ
  }
}

function setActive(id) {
  active = id;
  listeners.forEach((listener) => listener());
}

export function startTour(id) {
  pending = null;
  markSeen(id);
  setActive(id);
}

export function requestAutoTour(id) {
  if (hasSeenTour(id)) return;
  if (!active) startTour(id);
  else if (active !== id) pending = id;
}

/** `completed`: xem hết. Bấm Bỏ qua thì không mở tiếp bộ đang chờ (lần sau vào trang đó sẽ tự mở). */
export function endTour(completed) {
  const next = completed ? pending : null;
  pending = null;
  setActive(null);
  if (next && !hasSeenTour(next)) startTour(next);
}

/** Rời trang thì bỏ hướng dẫn của trang đó. */
export function cancelTour(id) {
  if (pending === id) pending = null;
  if (active === id) setActive(null);
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useActiveTour = () => useSyncExternalStore(subscribe, () => active);
