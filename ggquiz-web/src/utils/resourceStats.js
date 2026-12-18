/**
 * Kho chỉ số phổ biến của học liệu (hoàn thành, xem, lưu, chia sẻ...). Các thẻ hiện cùng lúc được gộp thành
 * một lần hỏi máy chủ; số giữ lại một lúc để chuyển trang không phải hỏi lại. Máy chủ lỗi (hoặc bản cũ chưa
 * có đường dẫn này) thì thẻ chỉ hiện những số đã có sẵn trong dữ liệu của nó.
 */
import api from "../api/client";

const TTL_MS = 30_000;
const RETRY_MS = 60_000;
// Máy chủ nhận tối đa chừng này mã mỗi loại trong một lần hỏi
const BATCH = 500;

const cache = new Map(); // "type:id" → { data, at }
const listeners = new Map(); // "type:id" → Set<listener>
const pending = new Map(); // type → Set<id>
let scheduled = false;
let failedAt = 0;

const keyOf = (type, id) => `${type}:${id}`;
const emit = (key) => listeners.get(key)?.forEach((listener) => listener());

export const getStats = (type, id) => cache.get(keyOf(type, id))?.data || null;

async function flush() {
  scheduled = false;
  const params = {};
  for (const [type, ids] of pending) {
    const batch = [...ids].slice(0, BATCH);
    params[type] = batch.join(",");
    batch.forEach((id) => ids.delete(id));
    if (!ids.size) pending.delete(type);
  }
  if (pending.size) schedule();
  if (!Object.keys(params).length) return;

  try {
    const { data } = await api.get("/leaderboard/stats", { params, skipAuthHandler: true });
    const at = Date.now();
    for (const [type, rows] of Object.entries(data || {})) {
      for (const [id, metrics] of Object.entries(rows)) {
        const key = keyOf(type, id);
        cache.set(key, { data: metrics, at });
        emit(key);
      }
    }
  } catch {
    failedAt = Date.now();
  }
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  setTimeout(flush, 30);
}

function request(type, id) {
  if (Date.now() - failedAt < RETRY_MS) return;
  if (!pending.has(type)) pending.set(type, new Set());
  pending.get(type).add(id);
  schedule();
}

export function subscribeStats(type, id, listener) {
  const key = keyOf(type, id);
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key).add(listener);
  const entry = cache.get(key);
  if (!entry || Date.now() - entry.at > TTL_MS) request(type, id);
  return () => {
    listeners.get(key)?.delete(listener);
    if (!listeners.get(key)?.size) listeners.delete(key);
  };
}

/** Hỏi lại máy chủ vì con số vừa đổi ở phía đó (ví dụ vừa lưu hay chia sẻ). */
export function refreshStats(type, id) {
  const key = keyOf(type, id);
  const entry = cache.get(key);
  if (entry) entry.at = 0;
  if (listeners.has(key)) request(type, id);
}
