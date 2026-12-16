// Giọng của Siêu thú: đọc một lượt nói gồm một hay nhiều đoạn { text, lang } với tốc độ chọn được.
import { useCallback, useEffect, useRef, useState } from "react";
import { speakText, stopSpeaking } from "../utils/speech";

export default function useSpeechOutput() {
  const [playingId, setPlayingId] = useState(null);
  // Mỗi lần dừng hay đọc câu mới thì tăng, để lượt đọc cũ không chạy tiếp
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current += 1;
    stopSpeaking();
    setPlayingId(null);
  }, []);

  const speak = useCallback(async (id, parts, rate = 1) => {
    turn.current += 1;
    const mine = turn.current;
    setPlayingId(id);
    try {
      for (const { text, lang } of parts.filter((part) => part.text)) {
        await speakText(text, { lang, rate });
        if (turn.current !== mine) return;
      }
    } catch (error) {
      // Không phát được: phụ đề vẫn còn, người học bấm nghe lại sau
      console.warn("Không đọc được câu của Siêu thú:", error);
    }
    if (turn.current === mine) setPlayingId(null);
  }, []);

  useEffect(() => stop, [stop]);

  return { playingId, speak, stop };
}
