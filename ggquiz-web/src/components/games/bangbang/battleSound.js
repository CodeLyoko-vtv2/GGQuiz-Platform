// Âm thanh trận đấu: theo công tắc âm thanh chung của GGQuiz và nút tắt tiếng của trò chơi.
import { playSound } from "../../../utils/gameAudio";
import { isUiSoundOn } from "../../../utils/uiSound";

// Nhiều vụ nổ cùng lúc chỉ phát một tiếng để không vỡ loa
const GAP = 70;
const lastPlayed = new Map();

export function playBattleSound(name) {
  if (!isUiSoundOn()) return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? -GAP) < GAP) return;
  lastPlayed.set(name, now);
  playSound(name);
}
