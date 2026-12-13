// Công tắc tiếng trong trò chơi: theo công tắc âm thanh chung của GGQuiz và nút tắt riêng của trò chơi.
import { useCallback, useState, useSyncExternalStore } from "react";
import { isMuted, setMuted } from "../../utils/gameAudio";
import { isUiSoundOn, setUiSoundOn, subscribeUiSound } from "../../utils/uiSound";

/** [đang có tiếng, hàm bật/tắt] */
export default function useGameSound() {
  const soundOn = useSyncExternalStore(subscribeUiSound, isUiSoundOn);
  const [muted, setMutedState] = useState(isMuted);
  const audible = soundOn && !muted;

  const toggle = useCallback(() => {
    setMuted(audible);
    setMutedState(audible);
    // Đang tắt do công tắc chung thì bật luôn công tắc đó
    if (!audible && !isUiSoundOn()) setUiSoundOn(true);
  }, [audible]);

  return [audible, toggle];
}
