import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { mediaUrl } from "../api/client";
import { speakText, stopSpeaking } from "../utils/speech";
import { t } from "../i18n";
import useHoldBgm from "./useHoldBgm";

/**
 * Phát âm thanh trong bài: mỗi lúc chỉ một thứ phát, là tệp đã tải lên (url) hoặc giọng đọc
 * tự động (text). `play(key, items)` đọc lần lượt; bấm lại cùng `key` thì dừng.
 */
export default function useSpeechPlayer(lang) {
  const [playing, setPlaying] = useState({ key: "", line: "" });
  // Mỗi lần dừng tăng lượt lên để vòng đọc cũ biết mình đã bị hủy
  const turn = useRef(0);
  const audio = useRef(null);
  const release = useRef(null);
  const playingKey = useRef("");

  const halt = useCallback(() => {
    turn.current += 1;
    playingKey.current = "";
    stopSpeaking();
    audio.current?.pause();
    audio.current = null;
    release.current?.();
    release.current = null;
  }, []);

  const stop = useCallback(() => {
    halt();
    setPlaying({ key: "", line: "" });
  }, [halt]);

  useEffect(() => halt, [halt]);

  const playFile = (url) =>
    new Promise((resolve, reject) => {
      const element = new Audio(mediaUrl(url));
      audio.current = element;
      release.current = resolve;
      element.onended = resolve;
      element.onerror = () => reject(new Error("audio"));
      element.play().catch(reject);
    });

  // Đang phát bài nghe thì nhạc nền nhường hẳn
  useHoldBgm(Boolean(playing.key));

  const play = async (key, items) => {
    if (playingKey.current === key) {
      stop();
      return;
    }
    halt();
    const mine = turn.current;
    playingKey.current = key;
    try {
      for (const item of items) {
        if (mine !== turn.current) return;
        setPlaying({ key, line: item.line || "" });
        if (item.url) await playFile(item.url);
        else if (!(await speakText(item.text, { lang })) && mine === turn.current) throw new Error("tts");
      }
    } catch {
      if (mine === turn.current) toast.error(t("Không phát được âm thanh."));
    }
    if (mine === turn.current) {
      playingKey.current = "";
      setPlaying({ key: "", line: "" });
    }
  };

  return { playingKey: playing.key, playingLine: playing.line, play, stop };
}
