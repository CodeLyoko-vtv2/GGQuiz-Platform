// Kỷ lục cá nhân của các trò chơi, lưu trên trình duyệt theo tài khoản và học phần.
import { getStoredUser } from "../api/client";
import { intlLocale } from "../i18n";

const storageKey = () => `gg_game_records_${getStoredUser()?.id || "guest"}`;

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(storageKey()) || "{}") || {};
  } catch {
    return {};
  }
}

/** { [gameId]: { score, timeMs, accuracy, maxCombo, plays } } */
export const loadRecords = (setId) => readAll()[setId] || {};

/**
 * Ghi kết quả một trận. `timeMs` chỉ tính khi hoàn thành hết các đợt.
 * Trả về { newScore, newTime, previous, saved }.
 */
export function saveRecord(setId, gameId, { score, accuracy, maxCombo, timeMs }) {
  const all = readAll();
  const previous = all[setId]?.[gameId] || null;
  const bestTime = Math.min(previous?.timeMs ?? Infinity, timeMs ?? Infinity);
  const record = {
    score: Math.max(previous?.score ?? 0, score),
    timeMs: Number.isFinite(bestTime) ? bestTime : null,
    accuracy: Math.max(previous?.accuracy ?? 0, accuracy ?? 0),
    maxCombo: Math.max(previous?.maxCombo ?? 0, maxCombo),
    plays: (previous?.plays ?? 0) + 1,
  };
  let saved = true;
  try {
    localStorage.setItem(storageKey(), JSON.stringify({ ...all, [setId]: { ...all[setId], [gameId]: record } }));
  } catch (error) {
    console.warn("Không lưu được kỷ lục:", error);
    saved = false;
  }
  return {
    previous,
    saved,
    newScore: Boolean(previous) && score > previous.score,
    newTime: previous?.timeMs != null && timeMs != null && timeMs < previous.timeMs,
  };
}

export const formatScore = (value) => Number(value || 0).toLocaleString(intlLocale());

/** 83456 → "01:23.45" */
export function formatTime(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 10));
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 6000))}:${pad(Math.floor(total / 100) % 60)}.${pad(total % 100)}`;
}
