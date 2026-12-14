// Nhập bằng giọng nói qua bộ nhận diện có sẵn của trình duyệt (Chrome, Edge, Safari), không qua máy chủ.

import { useCallback, useEffect, useRef, useState } from "react";
import useHoldBgm from "./useHoldBgm";

const SILENCE_MS = 3000; // ngưng nói chừng này thì tự dừng
const NO_SPEECH_MS = 10000; // bấm micro mà không nói gì
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// Tiếng Nhật, Trung, Thái viết liền, không chèn khoảng trắng giữa các câu nghe được
const joiner = (lang) => (/^(ja|zh|th)/.test(lang) ? "" : " ");
const joinSpoken = (base, spoken, lang) => {
  if (!base) return spoken.charAt(0).toLocaleUpperCase(lang) + spoken.slice(1);
  const gluey = /[\u0e00-\u0e7f\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]$/.test(base) && !joiner(lang);
  return `${base}${gluey ? "" : " "}${spoken}`;
};

function closeMeter(session) {
  session.stream?.getTracks().forEach((track) => track.stop());
  session.context?.close().catch(() => {});
  session.stream = null;
  session.context = null;
  session.analyser = null;
}

/**
 * `onTranscript(text)` nhận toàn bộ nội dung ô nhập (chữ có sẵn + chữ vừa nghe được).
 * `onError(code)` nhận mã lỗi của Web Speech API, hoặc "unsupported" / "start-failed".
 * `onEnd({ heard })` (tùy chọn) gọi khi một phiên nghe tự kết thúc hay được `stop()`, không gọi khi `cancel()`.
 */
export default function useSpeechInput({ onTranscript, onError, onEnd }) {
  const [listening, setListening] = useState(false);
  useHoldBgm(listening);
  const sessionRef = useRef(null);
  const handlersRef = useRef({ onTranscript, onError, onEnd });

  useEffect(() => {
    handlersRef.current = { onTranscript, onError, onEnd };
  });

  // Bỏ phiên nghe ngay, không nhận thêm chữ (khi gửi tin, gõ tay, đóng khung)
  const cancel = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    sessionRef.current = null;
    clearTimeout(session.timer);
    closeMeter(session);
    const { recognition } = session;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    recognition.abort();
    setListening(false);
  }, []);

  // Dừng thu âm nhưng vẫn nhận nốt phần chữ đang xử lý
  const stop = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    session.stopped = true;
    clearTimeout(session.timer);
    closeMeter(session);
    setListening(false);
    session.recognition.stop();
  }, []);

  // Đo âm lượng để vẽ sóng âm. Điện thoại không mở thêm luồng micro vì sẽ tranh với bộ nhận diện.
  const openMeter = async (session) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (sessionRef.current !== session || session.stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      context.resume().catch(() => {});
      Object.assign(session, { stream, context, analyser, samples: new Uint8Array(analyser.fftSize) });
    } catch (error) {
      // Sóng âm chạy hiệu ứng mặc định; nếu do chưa cấp quyền thì bộ nhận diện sẽ báo
      console.warn("Không đo được âm lượng micro:", error);
    }
  };

  const start = useCallback(
    (baseText, lang) => {
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition) {
        handlersRef.current.onError("unsupported");
        return;
      }
      cancel();

      const recognition = new Recognition();
      recognition.lang = lang;
      recognition.interimResults = true;
      // Android lặp chữ ở chế độ nghe liên tục, nên trên điện thoại mỗi lần bấm nghe một câu
      recognition.continuous = !IS_MOBILE;
      const session = { recognition, heard: false, stopped: false };
      const base = baseText.trimEnd();

      const waitForSilence = (ms) => {
        clearTimeout(session.timer);
        session.timer = setTimeout(() => {
          if (!session.heard) handlersRef.current.onError("no-speech");
          stop();
        }, ms);
      };

      recognition.onresult = (event) => {
        const spoken = Array.from(event.results, (result) => result[0].transcript.trim())
          .filter(Boolean)
          .join(joiner(lang));
        if (!spoken) return;
        session.heard = true;
        handlersRef.current.onTranscript(joinSpoken(base, spoken, lang));
        if (!session.stopped) waitForSilence(SILENCE_MS);
      };
      recognition.onerror = (event) => {
        if (event.error === "aborted" || (event.error === "no-speech" && session.heard)) return;
        handlersRef.current.onError(event.error);
      };
      recognition.onend = () => {
        if (sessionRef.current !== session) return;
        sessionRef.current = null;
        clearTimeout(session.timer);
        closeMeter(session);
        setListening(false);
        handlersRef.current.onEnd?.({ heard: session.heard });
      };

      try {
        recognition.start();
      } catch (error) {
        console.warn("Không khởi động được nhận diện giọng nói:", error);
        handlersRef.current.onError("start-failed");
        return;
      }
      sessionRef.current = session;
      setListening(true);
      waitForSilence(NO_SPEECH_MS);
      if (!IS_MOBILE) openMeter(session);
    },
    [cancel, stop]
  );

  /** Âm lượng hiện tại trong khoảng 0..1, hoặc null khi không đo được. */
  const getLevel = useCallback(() => {
    const session = sessionRef.current;
    if (!session?.analyser || session.context.state !== "running") return null;
    session.analyser.getByteTimeDomainData(session.samples);
    let sum = 0;
    for (const sample of session.samples) sum += ((sample - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / session.samples.length) * 5);
  }, []);

  useEffect(() => cancel, [cancel]);

  return { listening, start, stop, cancel, getLevel };
}
