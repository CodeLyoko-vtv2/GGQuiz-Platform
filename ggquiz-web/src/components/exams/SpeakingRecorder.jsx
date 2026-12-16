import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Lock, Mic, Square } from "lucide-react";
import { t } from "../../i18n";
import useHoldBgm from "../../hooks/useHoldBgm";
import { suspendFocusGuard } from "../../hooks/useExamProctorGuard";

function formatClock(total) {
  const safe = Math.max(0, total);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Ghi âm câu trả lời. Có `attempts` (useSpeakingAttempts) thì mỗi `attemptId` chỉ được thu đúng
 * một lần; không có thì ghi lại bao nhiêu lần cũng được (giám khảo thu âm nhận xét).
 */
function SpeakingRecorder({ value, onChange, readOnly = false, attempts = null, attemptId }) {
  const [recording, setRecording] = useState(false);
  useHoldBgm(recording);
  const [starting, setStarting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState(() => Array(16).fill(8));
  // Phiên ghi đang chạy: { recorder, done, timer, raf, discard }
  const sessionRef = useRef(null);
  const startingRef = useRef(null);
  const mountedRef = useRef(true);
  const secondsRef = useRef(0);
  const propsRef = useRef({});
  propsRef.current = { onChange, attempts, attemptId };

  const once = Boolean(attempts);
  const id = String(attemptId);
  const locked = once && !recording && (attempts.used.has(id) || Boolean(value?.dataUrl));
  const busyElsewhere = once && attempts.activeId !== null && attempts.activeId !== id;

  const stop = () => {
    // Còn đang xin quyền micro: hủy yêu cầu, chưa tính là đã dùng lượt
    if (startingRef.current) startingRef.current.cancelled = true;
    const session = sessionRef.current;
    if (!session) return Promise.resolve(null);
    if (session.recorder.state !== "inactive") session.recorder.stop();
    return session.done;
  };

  const register = attempts?.register;
  const stopRef = useRef(stop);
  stopRef.current = stop;

  useEffect(() => {
    if (!register) return undefined;
    return register(() => stopRef.current());
  }, [register]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      // Lượt thu duy nhất vẫn được giữ lại; ghi âm nhận xét thì bỏ như trước
      if (sessionRef.current && !propsRef.current.attempts) sessionRef.current.discard = true;
      stopRef.current();
    };
  }, []);

  const startRecording = async () => {
    if (startingRef.current || sessionRef.current || locked || busyElsewhere) return;
    const request = { cancelled: false };
    startingRef.current = request;
    setStarting(true);
    // Giữ chỗ ngay từ lúc xin quyền micro để không thu hai câu cùng lúc
    attempts?.setActiveId(id);

    let stream;
    let context;
    try {
      // Hộp thoại xin quyền micro của trình duyệt lấy tiêu điểm: phòng thi thật không coi là rời đề
      suspendFocusGuard(20000);
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      suspendFocusGuard(0);
      if (request.cancelled || !mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 128;
      context.createMediaStreamSource(stream).connect(analyser);

      const recorder = new MediaRecorder(stream);
      const chunks = [];
      const session = { recorder, timer: null, raf: null, discard: false };

      session.done = new Promise((resolve) => {
        recorder.ondataavailable = (event) => {
          if (event.data.size) chunks.push(event.data);
        };
        recorder.onstop = async () => {
          clearInterval(session.timer);
          cancelAnimationFrame(session.raf);
          stream.getTracks().forEach((track) => track.stop());
          context.close();
          sessionRef.current = null;
          const { attempts: current, attemptId: currentId, onChange: emit } = propsRef.current;
          let result = null;
          try {
            if (!session.discard) {
              const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
              if (!blob.size) throw new Error("empty");
              const next = { dataUrl: await readAsDataUrl(blob), duration: secondsRef.current };
              emit?.(next);
              result = { id: currentId, value: next };
            }
          } catch {
            // Không thu được gì thì trả lại lượt cho thí sinh
            current?.release(currentId);
            toast.error(t("Không thu được âm thanh. Hãy kiểm tra micro rồi thử lại."));
          } finally {
            current?.setActiveId(null);
            setRecording(false);
            resolve(result);
          }
        };
      });

      recorder.start();
      sessionRef.current = session;
      // Lượt được tính ngay khi bắt đầu ghi, nên tải lại trang giữa chừng cũng không ghi lại được
      attempts?.markUsed(id);
      secondsRef.current = 0;
      setSeconds(0);
      setRecording(true);
      session.timer = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
      }, 1000);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tickWave = () => {
        analyser.getByteFrequencyData(data);
        setLevels(
          Array.from({ length: 16 }, (_, i) => {
            const slice = data.slice(i * 4, i * 4 + 4);
            const avg = slice.reduce((sum, n) => sum + n, 0) / (slice.length || 1);
            return 6 + (avg / 255) * 28;
          })
        );
        session.raf = requestAnimationFrame(tickWave);
      };
      tickWave();
    } catch {
      suspendFocusGuard(0);
      stream?.getTracks().forEach((track) => track.stop());
      context?.close();
      toast.error(t("Không dùng được micro. Hãy cấp quyền micro cho trang web rồi thử lại."), {
        id: "speaking-mic",
      });
    } finally {
      startingRef.current = null;
      setStarting(false);
      if (!sessionRef.current) attempts?.setActiveId(null);
    }
  };

  const button = () => {
    if (readOnly) {
      return <p className="text-sm font-bold text-purple-700">{t("Bài ghi âm đã nộp")}</p>;
    }
    if (locked) {
      return (
        <button
          type="button"
          disabled
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-500 dark:border-gg-border"
        >
          <Lock className="h-4 w-4" />
          {t("Đã thu âm (1/1)")}
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={recording ? stop : startRecording}
        // Chặn bấm đúp làm mất lượt duy nhất: ghi ít nhất 1 giây mới dừng được
        disabled={starting || busyElsewhere || (once && recording && seconds < 1)}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
          recording ? "bg-red-600 hover:bg-red-700" : "bg-purple-600 hover:bg-purple-700"
        }`}
      >
        {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        {recording ? t("Dừng ghi") : t("Thu âm")}
      </button>
    );
  };

  const hint = () => {
    if (readOnly) return t("Bạn chưa thu âm câu này.");
    if (recording) return t("Đang ghi âm... Bấm Dừng ghi khi bạn trả lời xong.");
    if (locked) return t("Lượt thu âm duy nhất của câu này đã được dùng.");
    if (starting) return t("Đang chờ quyền dùng micro...");
    if (busyElsewhere) return t("Hãy dừng bản ghi ở câu khác trước.");
    if (once) return t("Bạn chỉ được thu âm 1 lần cho câu này. Bấm Thu âm khi đã sẵn sàng.");
    return t("Bấm Thu âm để ghi câu trả lời trực tiếp trên web.");
  };

  return (
    <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4 dark:border-gg-border dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {button()}
        <div className="flex items-center gap-2">
          {recording ? (
            <span role="status" className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
              {t("Đang ghi âm")}
            </span>
          ) : null}
          <p className="text-lg font-black tabular-nums text-purple-800 dark:text-white">
            {formatClock(recording ? seconds : value?.duration || 0)}
          </p>
        </div>
      </div>
      <div className="mt-4 flex h-10 items-end justify-center gap-1">
        {levels.map((height, index) => (
          <span
            key={index}
            className={`w-1.5 rounded-full ${recording ? "bg-purple-600" : "bg-purple-200"}`}
            style={{ height: `${recording ? height : 8}px` }}
          />
        ))}
      </div>
      {value?.dataUrl && !recording ? (
        <audio controls src={value.dataUrl} className="mt-4 w-full">
          {t("Trình duyệt không hỗ trợ audio.")}
        </audio>
      ) : (
        <p className="mt-3 text-center text-xs text-purple-500">{hint()}</p>
      )}
    </div>
  );
}

export default SpeakingRecorder;
