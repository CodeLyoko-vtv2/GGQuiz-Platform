// Thiết lập ván nhớ trên trình duyệt: điểm gốc và độ khó dùng chung; cửa người chơi theo bộ thẻ.
import { DIFFICULTIES, LP_OPTIONS } from "../../../domain/magicDuel/config";
import { normalizeSeat } from "../../../domain/magicDuel/vocabulary";

const SHARED_KEY = "gg_magic_duel_setup";
const seatKey = (setId) => `gg_magic_duel_seat_${setId}`;

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};

export function loadSetup(setId, targets) {
  const shared = read(SHARED_KEY) || {};
  return {
    lp: LP_OPTIONS.includes(shared.lp) ? shared.lp : LP_OPTIONS[0],
    difficulty: Object.hasOwn(DIFFICULTIES, shared.difficulty) ? shared.difficulty : "pro",
    seat: normalizeSeat(read(seatKey(setId)), targets),
  };
}

export function saveSetup(setId, { lp, difficulty, seat }) {
  try {
    localStorage.setItem(SHARED_KEY, JSON.stringify({ lp, difficulty }));
    localStorage.setItem(seatKey(setId), JSON.stringify(seat));
  } catch (error) {
    console.warn("Không lưu được thiết lập ván bài:", error);
  }
}
