// Thiết lập trận nhớ trên trình duyệt: tốc độ, hướng âm thanh, độ khó dùng chung; "nghe gì gõ gì" theo bộ thẻ.
import { DIFFICULTIES, RATES } from "../../../domain/valorantListen/config";
import { normalizeChoice } from "../../../domain/valorantListen/vocabulary";

const SHARED_KEY = "gg_listen_setup";
const choiceKey = (setId) => `gg_listen_choice_${setId}`;

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || {};
  } catch {
    return {};
  }
};

export function loadSetup(setId, targets) {
  const shared = read(SHARED_KEY);
  return {
    rate: RATES.includes(shared.rate) ? shared.rate : 1,
    stereo: shared.stereo !== false,
    difficulty: Object.hasOwn(DIFFICULTIES, shared.difficulty) ? shared.difficulty : "agent",
    choice: normalizeChoice(read(choiceKey(setId)), targets),
  };
}

export function saveSetup(setId, { rate, stereo, difficulty, choice }) {
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify({ rate, stereo, difficulty }));
    localStorage.setItem(choiceKey(setId), JSON.stringify(choice));
  } catch (error) {
    console.warn("Không lưu được thiết lập trận đấu:", error);
  }
}
