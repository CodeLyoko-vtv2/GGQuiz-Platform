// Cài đặt trận đấu nhớ trên trình duyệt: đội hình và độ khó dùng chung, cách luyện nói theo bộ thẻ.
import { DIFFICULTIES, TANKS } from "../../../domain/bangbang/config";
import { normalizeSpeech } from "../../../domain/bangbang/vocabulary";

const SHARED_KEY = "gg_bangbang_setup";
const speechKey = (setId) => `gg_bangbang_speech_${setId}`;

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || {};
  } catch {
    return {};
  }
};

export const hasSpeechRecognition = () => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

export function loadSetup(setId, targets) {
  const shared = read(SHARED_KEY);
  const squad = TANKS.map((tank) => tank.id).filter((id) => shared.squad?.includes(id));
  return {
    squad: squad.length ? squad : TANKS.map((tank) => tank.id),
    difficulty: Object.hasOwn(DIFFICULTIES, shared.difficulty) ? shared.difficulty : "commander",
    speech: normalizeSpeech(read(speechKey(setId)), targets),
  };
}

export function saveSetup(setId, { squad, difficulty, speech }) {
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify({ squad, difficulty }));
    localStorage.setItem(speechKey(setId), JSON.stringify(speech));
  } catch (error) {
    console.warn("Không lưu được thiết lập trận đấu:", error);
  }
}
