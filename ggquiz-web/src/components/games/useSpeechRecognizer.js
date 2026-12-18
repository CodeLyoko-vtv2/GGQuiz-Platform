// Nghe liên tục bằng Web Speech API cho trò luyện nói, kèm đo âm lượng để vẽ sóng âm.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const getRecognition = () => window.SpeechRecognition || window.webkitSpeechRecognition;

/**
 * `active` bật/tắt bộ nhận diện, `meter` bật/tắt đo âm lượng, `resetKey` đổi thì nghe lại từ đầu.
 * `onResult({ heard, candidates, segments })`: câu đã nghe được và các cách hiểu để so đáp án.
 * `segments`: các đoạn vừa đổi, { key, final, alternatives } — `key` giữ nguyên khi một đoạn được nghe thêm.
 * `status`: idle | listening | denied | unsupported | error (mã lỗi ở `error`).
 */
export default function useSpeechRecognizer({ active, meter, lang, resetKey, onResult }) {
  const [state, setState] = useState({ status: "idle", error: "" });
  const [attempt, setAttempt] = useState(0);
  const resultRef = useRef(onResult);
  const meterRef = useRef(null);
  const streamRef = useRef(0);

  useLayoutEffect(() => {
    resultRef.current = onResult;
  });

  useEffect(() => {
    const Recognition = getRecognition();
    if (!active || !Recognition) return undefined;
    let recognition = null;
    let timer = 0;
    let closed = false;

    const listen = () => {
      let failed = false;
      streamRef.current += 1;
      const stream = streamRef.current;
      recognition = new Recognition();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.maxAlternatives = 5;
      // Điện thoại lặp chữ ở chế độ nghe liên tục: nghe từng câu rồi tự mở lại
      recognition.continuous = !IS_MOBILE;
      recognition.onstart = () => setState({ status: "listening", error: "" });
      recognition.onresult = (event) => {
        const results = Array.from(event.results);
        const heard = results
          .map((result) => result[0].transcript.trim())
          .filter(Boolean)
          .join(" ");
        const candidates = [
          heard,
          ...results.slice(event.resultIndex).flatMap((result) => Array.from(result, (item) => item.transcript)),
        ];
        const segments = results.slice(event.resultIndex).map((result, offset) => ({
          key: `${stream}:${event.resultIndex + offset}`,
          final: Boolean(result.isFinal),
          alternatives: Array.from(result, (item) => item.transcript.trim()).filter(Boolean),
        }));
        resultRef.current({ heard, candidates, segments });
      };
      recognition.onerror = (event) => {
        // Im lặng hoặc tự mình hủy thì cứ nghe lại
        if (event.error === "no-speech" || event.error === "aborted") return;
        failed = true;
        const denied = event.error === "not-allowed" || event.error === "service-not-allowed";
        setState({ status: denied ? "denied" : "error", error: event.error });
      };
      recognition.onend = () => {
        if (!closed && !failed) timer = setTimeout(listen, 250);
      };
      try {
        recognition.start();
      } catch (error) {
        console.warn("Không khởi động được nhận diện giọng nói:", error);
        setState({ status: "error", error: "start-failed" });
      }
    };
    listen();

    return () => {
      closed = true;
      clearTimeout(timer);
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      recognition.abort();
    };
  }, [active, lang, resetKey, attempt]);

  // Điện thoại không mở thêm luồng micro vì sẽ tranh với bộ nhận diện
  useEffect(() => {
    if (!meter || IS_MOBILE || !navigator.mediaDevices?.getUserMedia) return undefined;
    let closed = false;
    let stream = null;
    let context = null;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((media) => {
        if (closed) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        context = new AudioContext();
        const analyser = context.createAnalyser();
        analyser.fftSize = 512;
        context.createMediaStreamSource(media).connect(analyser);
        context.resume().catch(() => {});
        meterRef.current = { analyser, context, samples: new Uint8Array(analyser.fftSize) };
      })
      .catch((error) => console.warn("Không đo được âm lượng micro:", error));
    return () => {
      closed = true;
      meterRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());
      context?.close().catch(() => {});
    };
  }, [meter]);

  /** Âm lượng 0..1, hoặc null khi không đo được. */
  const getLevel = useCallback(() => {
    const source = meterRef.current;
    if (!source || source.context.state !== "running") return null;
    source.analyser.getByteTimeDomainData(source.samples);
    let sum = 0;
    for (const sample of source.samples) sum += ((sample - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / source.samples.length) * 5);
  }, []);

  const retry = useCallback(() => {
    setState({ status: "idle", error: "" });
    setAttempt((value) => value + 1);
  }, []);

  let status = state.status;
  if (!getRecognition()) status = "unsupported";
  else if (!active && status === "listening") status = "idle";

  return { status, error: state.error, getLevel, retry };
}
