// Điểm, chuỗi nhân, lá chắn, đồng hồ và danh sách cần ôn của một trận.
import { playSound } from "../../utils/gameAudio";

export const MAX_MULTIPLIER = 8;

/**
 * `onChange(hud)` cập nhật thanh trạng thái; `onFinish(tổng kết, số giây chờ hiệu ứng)` gọi đúng một lần.
 * `shields = null`: trò tính giờ, không có lá chắn.
 */
export function createSession({ shields, onChange, onFinish }) {
  const state = { score: 0, combo: 0, maxCombo: 0, correct: 0, wrong: 0, shields, wave: 1, waves: 1, over: false };
  const review = new Map();
  let banked = 0;
  let since = performance.now();

  const elapsed = () => banked + (since === null ? 0 : performance.now() - since);
  const note = (card) => {
    if (card) review.set(card.id, card);
  };
  const publish = () =>
    onChange({ score: state.score, combo: state.combo, shields: state.shields, wave: state.wave, waves: state.waves });

  function finish({ completed, reason = completed ? "done" : "shields", timeMs, delay = 0.9 }) {
    if (state.over) return;
    state.over = true;
    const attempts = state.correct + state.wrong;
    onFinish(
      {
        completed,
        reason,
        score: state.score,
        maxCombo: state.maxCombo,
        accuracy: attempts ? Math.round((state.correct * 100) / attempts) : null,
        timeMs: Math.round(timeMs ?? elapsed()),
        review: [...review.values()],
      },
      delay
    );
  }

  return {
    elapsed,
    finish,
    isOver: () => state.over,
    setPaused(paused) {
      if (paused && since !== null) {
        banked = elapsed();
        since = null;
      } else if (!paused && since === null) {
        since = performance.now();
      }
    },
    setWave(wave, waves) {
      state.wave = wave;
      state.waves = waves;
      publish();
    },
    /** Trả lời đúng: trả về chuỗi hiện tại. */
    hit(card, base) {
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.correct += 1;
      state.score += base * Math.min(MAX_MULTIPLIER, state.combo);
      publish();
      return state.combo;
    },
    /** Chọn sai, bỏ lọt. `shield`: mất một lá chắn, hết lá chắn thì thua. */
    miss(cards, { shield = false, delay } = {}) {
      state.combo = 0;
      state.wrong += 1;
      cards.forEach(note);
      if (shield && state.shields !== null) {
        state.shields = Math.max(0, state.shields - 1);
        playSound("shield");
      }
      publish();
      if (state.shields === 0) finish({ completed: false, delay });
    },
    /** Gõ sai một nhịp (chưa mất lá chắn). */
    slip(card) {
      state.combo = 0;
      state.wrong += 1;
      note(card);
      publish();
    },
    /** Bỏ qua hoặc chưa kịp làm: đưa vào danh sách ôn, không tính vào độ chính xác. */
    skip(card) {
      state.combo = 0;
      note(card);
      publish();
    },
  };
}
