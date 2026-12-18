import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { AlertTriangle, LogOut, Maximize2 } from "lucide-react";
import api, { getApiErrorMessage } from "../../api/client";
import ExamFinishScreen from "../../components/exams/ExamFinishScreen";
import TakeQuestionBlock from "../../components/exams/TakeQuestionBlock";
import ExamSectionPager from "../../components/exams/take/ExamSectionPager";
import QuestionPalette from "../../components/exams/take/QuestionPalette";
import TakeControlBar from "../../components/exams/take/TakeControlBar";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import SubmitConfirmDialog from "../../components/exams/take/SubmitConfirmDialog";
import ProctorLockOverlay from "../../components/exams/take/ProctorLockOverlay";
import { proctorBlockedMessage } from "../../components/exams/take/proctorLabels";
import useExamProctorGuard from "../../hooks/useExamProctorGuard";
import useExamSectionPagination from "../../hooks/useExamSectionPagination";
import { currentAccountId } from "../../components/ai/aiActiveChat";
import useSpeakingAttempts from "../../hooks/useSpeakingAttempts";
import { dbGet, dbSet } from "../../utils/localDb";
import {
  formatSubmitTime,
  formatWorkDuration,
  groupExamQuestions,
  stripHtml,
  submissionLengthLabel,
} from "../../utils/examFormats";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";
import useHoldBgm from "../../hooks/useHoldBgm";

function formatTime(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// Chờ giây cuối thì bản ghi không kịp gửi lên máy chủ, nên dừng sớm hơn một chút
const RECORDING_CUTOFF_SECONDS = 4;

function isFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

async function enterFullscreen() {
  const el = document.documentElement;
  if (el.requestFullscreen) return el.requestFullscreen();
  if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
  throw new Error("fullscreen");
}

/** Bài đã lưu trên máy chủ ({ value }) đưa về dạng các ô trả lời đang dùng. */
function toViewAnswers(stored) {
  return Object.fromEntries(
    Object.entries(stored || {}).map(([key, item]) => {
      const value = String(item?.value || "");
      return [key, value.startsWith("data:audio") ? { dataUrl: value, duration: 0 } : value];
    })
  );
}

// Một câu báo chỉ hiện một lần (Ctrl+P và Ctrl+S, F12 và Ctrl+U... chung một câu)
const showBlocked = (kind) => {
  const message = proctorBlockedMessage(kind);
  toast.error(message, { id: `proctor-${message}` });
};

function LiveExamTaking() {
  useHoldBgm();
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [error, setError] = useState("");
  const [entered, setEntered] = useState(false);
  const [violation, setViolation] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const [quitOpen, setQuitOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const questionRefs = useRef({});
  // Đề đang bị khóa vì lý do gì (gửi kèm nhịp tim để giám thị thấy ngay)
  const lockRef = useRef(null);
  const answersRef = useRef(answers);
  const ignoreExitRef = useRef(false);
  const enteredRef = useRef(false);
  const finishedRef = useRef(false);
  const [accountId] = useState(currentAccountId);
  const speaking = useSpeakingAttempts(`ggquiz_speaking_used:${accountId}:${id}`);
  const { used: usedSpeaking, stopAll, markUsed } = speaking;
  const recordingKey = (questionId) => `speaking:${accountId}:${id}:${questionId}`;
  const restoreRef = useRef(Promise.resolve());

  answersRef.current = answers;
  enteredRef.current = entered;

  const persistPayload = () => {
    const payload = {};
    Object.entries(answersRef.current).forEach(([key, value]) => {
      if (value == null) return;
      if (typeof value === "object") {
        payload[key] = { value: value.dataUrl || JSON.stringify(value) };
        return;
      }
      payload[key] = { value: String(value) };
    });
    return payload;
  };

  const refresh = useCallback(async () => {
    const { data } = await api.get(`/live-exams/${id}/paper`);
    // Câu Nói máy chủ đã nhận bản ghi: khóa cả khi vào lại bằng trình duyệt khác
    if (data.lockedQuestionIds?.length) markUsed(data.lockedQuestionIds);
    setSession(data.session);
    setQuestions(data.questions || []);
    const mine = data.session?.me;
    if (mine && ["submitted", "quit"].includes(mine.status)) {
      finishedRef.current = true;
      // Tải lại trang sau khi nộp: lấy lại bài của chính mình để xem
      const saved = toViewAnswers(data.myAnswers);
      setAnswers((prev) => ({ ...saved, ...prev }));
      const workedSeconds =
        mine.startedAt && mine.submittedAt
          ? (new Date(mine.submittedAt) - new Date(mine.startedAt)) / 1000
          : (data.session?.durationMinutes || 45) * 60 - (data.session?.remainingSeconds || 0);
      setResult((prev) =>
        prev || {
          quit: mine.status === "quit",
          submittedAt: formatSubmitTime(mine.submittedAt || new Date()),
          durationLabel: formatWorkDuration(workedSeconds),
          lengthLabel: submissionLengthLabel({ ...saved, ...answersRef.current }),
        }
      );
    }
    if (data.session?.status === "ended" && mine && !["submitted", "quit"].includes(mine.status)) {
      await submitExam(false);
    }
    return data.session;
  }, [id, markUsed]);

  // Tải lại trang giữa giờ thi: lấy lại các bản ghi đã thu để vẫn nghe được và nộp đủ
  useEffect(() => {
    const ids = [...usedSpeaking];
    if (ids.length === 0) return;
    restoreRef.current = Promise.all(
      ids.map((questionId) =>
        dbGet(recordingKey(questionId))
          .then((value) => (value ? [questionId, value] : null))
          .catch(() => null)
      )
    ).then((found) => {
      const restored = Object.fromEntries(found.filter(Boolean));
      answersRef.current = { ...restored, ...answersRef.current };
      setAnswers((prev) => ({ ...restored, ...prev }));
    });
    // Chỉ chạy một lần lúc mở trang
  }, []);

  useEffect(() => {
    let cancelled = false;
    refresh().catch((err) => {
      if (!cancelled) setError(getApiErrorMessage(err));
    });
    const timer = setInterval(() => {
      // Đã nộp thì thôi hỏi máy chủ: công bố điểm sẽ báo qua chuông thông báo
      if (finishedRef.current) clearInterval(timer);
      else
        refresh().catch((err) => {
          // Giám thị hủy phòng khi chưa bắt đầu: phòng không còn nữa, báo cho thí sinh thay vì chờ mãi
          if (err?.response?.status === 404 && !cancelled) setError(t("Phòng thi đã bị giám thị hủy."));
        });
    }, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    const beat = setInterval(() => {
      if (finishedRef.current || !enteredRef.current) return;
      api
        .post(`/live-exams/${id}/heartbeat`, { answers: persistPayload(), proctor: { lock: lockRef.current } })
        .then(({ data }) => setSession(data.session))
        .catch(() => {});
    }, 5000);
    return () => clearInterval(beat);
  }, [id]);

  /** Gửi một lần cảnh báo kèm lý do (xem backend domain/proctor.js); trả về false nếu không tính. */
  const reportViolation = useCallback(
    async (reason) => {
      if (finishedRef.current || !enteredRef.current || ignoreExitRef.current) return false;
      try {
        const { data } = await api.post(`/live-exams/${id}/violation`, { reason });
        setViolation((prev) => Math.max(prev + 1, data.violationCount || 0));
      } catch {
        setViolation((prev) => prev + 1);
      }
      return true;
    },
    [id]
  );

  // Thoát toàn màn hình / rời tab: cảnh báo và bắt bật lại toàn màn hình
  const recordViolation = useCallback(
    async (reason) => {
      if (await reportViolation(reason)) setShowWarning(true);
    },
    [reportViolation]
  );

  useEffect(() => {
    const onFull = () => {
      if (!isFullscreen()) recordViolation("fullscreen");
    };
    const onVis = () => {
      if (document.hidden) recordViolation("tab");
    };
    document.addEventListener("fullscreenchange", onFull);
    document.addEventListener("webkitfullscreenchange", onFull);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("fullscreenchange", onFull);
      document.removeEventListener("webkitfullscreenchange", onFull);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [recordViolation]);

  useEffect(() => {
    const onLeave = (event) => {
      if (finishedRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  const submitExam = async (quit) => {
    if (submitting || finishedRef.current) return;
    setSubmitting(true);
    ignoreExitRef.current = true;
    try {
      await restoreRef.current;
      const recorded = await stopAll();
      recorded.forEach(({ id: questionId, value }) => {
        answersRef.current = { ...answersRef.current, [questionId]: value };
      });
      const { data } = await api.post(`/live-exams/${id}/submit`, {
        answers: persistPayload(),
        quit,
      });
      finishedRef.current = true;
      setSession(data.session);
      setResult({
        quit,
        submittedAt: formatSubmitTime(),
        durationLabel: formatWorkDuration(
          (session?.durationMinutes || 45) * 60 - (session?.remainingSeconds ?? 0)
        ),
        lengthLabel: submissionLengthLabel(answersRef.current),
      });
      if (document.exitFullscreen && isFullscreen()) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      ignoreExitRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnter = async () => {
    try {
      await enterFullscreen();
    } catch {
      toast.error(t("Trình duyệt đã chặn toàn màn hình. Hãy cho phép rồi thử lại."));
      return;
    }
    ignoreExitRef.current = true;
    setEntered(true);
    setShowWarning(false);
    try {
      await restoreRef.current;
      const { data } = await api.post(`/live-exams/${id}/heartbeat`, {
        answers: persistPayload(),
      });
      setSession(data.session);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
    setTimeout(() => {
      ignoreExitRef.current = false;
    }, 800);
  };

  const resumeAfterWarning = async () => {
    try {
      await enterFullscreen();
      setShowWarning(false);
    } catch {
      toast.error(t("Hãy bật lại chế độ toàn màn hình để tiếp tục."));
    }
  };

  // Câu Nói vừa thu xong: cất trong trình duyệt và gửi ngay, không đợi nhịp 5 giây
  const keepRecording = (questionId, value) => {
    answersRef.current = { ...answersRef.current, [questionId]: value };
    dbSet(recordingKey(questionId), value).catch(() => {
      toast.error(t("Không lưu được bản ghi trong trình duyệt. Đừng tải lại trang khi đang thi."));
    });
    if (finishedRef.current) return;
    api
      .post(`/live-exams/${id}/heartbeat`, { answers: persistPayload() })
      .then(({ data }) => setSession(data.session))
      .catch(() => {
        toast.error(t("Chưa gửi được bản ghi lên máy chủ. Hệ thống sẽ tự gửi lại."));
      });
  };

  // Gần hết giờ thì tự dừng bản đang ghi để kịp gửi đi
  useEffect(() => {
    if (!entered || session?.status !== "live") return undefined;
    const wait = Math.max(0, (session.remainingSeconds - RECORDING_CUTOFF_SECONDS) * 1000);
    const timer = setTimeout(stopAll, wait);
    return () => clearTimeout(timer);
  }, [entered, session, stopAll]);

  const groups = useMemo(() => groupExamQuestions(questions), [questions]);
  const pager = useExamSectionPagination({
    groups,
    questionCount: questions.length,
    currentIndex,
    setCurrentIndex,
    questionRefs,
  });
  const remaining = session?.remainingSeconds ?? 0;
  const totalSeconds = (session?.durationMinutes || 45) * 60;
  const progress = totalSeconds ? ((totalSeconds - remaining) / totalSeconds) * 100 : 0;
  const current = questions[currentIndex];

  const isAnswered = (question) => {
    const value = answers[question.id];
    if (value == null) return false;
    if (typeof value === "object") return Boolean(value.dataUrl);
    return Boolean(stripHtml(String(value)));
  };

  useEffect(() => {
    if (session?.status === "live" && remaining === 0 && entered && !finishedRef.current) {
      submitExam(false);
    }
  }, [remaining, session, entered]);

  // Chống sao chép suốt lúc đề còn hiện và phòng chưa đóng (kể cả xem lại bài khi người khác vẫn đang thi);
  // khóa cứng khi có thanh bên AI chỉ trong lúc đang làm bài
  const sessionLive = session?.status === "live";
  const handleLockChange = useCallback(
    (reason) => {
      lockRef.current = reason;
      if (finishedRef.current) return;
      // Báo ngay cho giám thị, không đợi nhịp tim 5 giây
      api
        .post(`/live-exams/${id}/heartbeat`, { proctor: { lock: reason } })
        .then(({ data }) => setSession(data.session))
        .catch(() => {});
    },
    [id]
  );
  const { lock } = useExamProctorGuard({
    protect: sessionLive && (entered || reviewing),
    watch: sessionLive && entered && !result,
    onViolation: reportViolation,
    onLockChange: handleLockChange,
    onBlocked: showBlocked,
  });

  const leaveLobby = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await api.post(`/live-exams/${id}/leave`);
      toast.success(t("Đã rời phòng chờ."));
      navigate("/practice-tests", { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setLeaving(false);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
        <div className="max-w-md rounded-3xl bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-semibold text-rose-600">{error}</p>
          <button
            type="button"
            onClick={() => navigate("/practice-tests")}
            className="mt-4 text-sm font-bold text-indigo-700"
          >
            {t("Về trang Bí kíp luyện rồng")}
          </button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gg-bg">
        <ThematicLoader size="page" label={t("Đang kết nối phòng thi...")} />
      </div>
    );
  }

  if (result && !reviewing) {
    // Điểm thi thật chỉ có sau khi giám thị công bố cả đợt
    const published = Boolean(session.me?.published);
    return (
      <ExamFinishScreen
        mode={published ? "score" : "pending"}
        quit={result.quit}
        title={session.exam?.title}
        score={session.me?.score ?? 0}
        maxScore={session.me?.maxScore || 10}
        submittedAt={result.submittedAt}
        durationLabel={result.durationLabel}
        lengthLabel={result.lengthLabel}
        reviewLabel={t("Xem lại bài đã nộp")}
        onReview={() => setReviewing(true)}
        backLabel={published ? t("Xem chi tiết kết quả") : t("Đến trang Kết quả thi")}
        onBack={() => navigate(`/exams/${session.exam.id}/results/${id}`)}
      />
    );
  }

  if ((session.status === "lobby" || !entered) && !reviewing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-indigo-300 uppercase">
            {t("Phòng thi thật")}
          </p>
          <h1 className="mt-2 text-2xl font-black">{session.exam?.title}</h1>
          <p className="mt-4 font-mono text-4xl font-black tracking-[0.2em] text-indigo-200">
            {session.code}
          </p>
          {session.status === "lobby" ? (
            <p className="mt-5 text-sm text-slate-300">
              {t("Đang chờ giám thị bấm")}{" "}<span className="font-bold">{t("Bắt đầu tính giờ")}</span>...
            </p>
          ) : (
            <p className="mt-5 text-sm text-slate-300">
              {t("Kỳ thi đã bắt đầu. Bấm bên dưới để vào toàn màn hình và làm bài.")}
            </p>
          )}
          <button
            type="button"
            onClick={handleEnter}
            disabled={session.status !== "live"}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-4 w-4" />
            {session.status === "live" ? t("Vào thi (toàn màn hình)") : t("Chờ bắt đầu")}
          </button>
          {session.status === "lobby" ? (
            <div className="mt-4">
              <button
                type="button"
                onClick={leaveLobby}
                disabled={leaving}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-300 transition hover:text-white disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                {leaving ? t("Đang rời phòng...") : t("Rời phòng chờ")}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <ProctorLockOverlay lock={lock} violationCount={violation || session.me?.violationCount || 0} />
      {showWarning ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-rose-950/80 px-4 backdrop-blur-sm">
          <div className="gg-dialog w-full max-w-lg p-8 text-center shadow-2xl">
            <AlertTriangle className="mx-auto h-14 w-14 text-rose-500" />
            <h2 className="mt-4 text-2xl font-black text-rose-700">
              {t("Bạn đã vi phạm quy chế thi")}
            </h2>
            <p className="mt-3 text-lg font-bold text-slate-800">
              {t("Lần vi phạm thứ {number}", { number: violation || session.me?.violationCount || 1 })}
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {t("Thoát toàn màn hình hoặc chuyển tab đã được ghi nhận và gửi về giám thị.")}
            </p>
            <button
              type="button"
              onClick={resumeAfterWarning}
              className="mt-6 rounded-xl bg-rose-600 px-6 py-3 text-sm font-extrabold text-white hover:bg-rose-700"
            >
              {t("Tiếp tục làm bài")}
            </button>
          </div>
        </div>
      ) : null}

      {/* Khóa đề: làm mờ và chặn mọi thao tác (kể cả bàn phím) cho tới khi đóng thanh bên */}
      <div className="gg-proctor-sheet flex flex-1 flex-col" data-locked={lock ? "" : undefined} inert={Boolean(lock)} translate="no">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-3 py-4 pb-36 lg:flex-row lg:px-6">
        <section className="min-w-0 flex-1 lg:w-[70%]">
          <div className="mb-4 rounded-2xl border border-rose-100 bg-white px-5 py-4 shadow-sm">
            <p className="text-xs font-bold tracking-wide text-rose-600 uppercase">
              {reviewing ? t("Xem lại bài đã nộp") : t("Thi thật · chống gian lận")}
            </p>
            <h1 className="mt-1 text-xl font-extrabold text-gray-900 sm:text-2xl">
              {session.exam?.title}
            </h1>
          </div>
          <ExamSectionPager
            ref={pager.pageTopRef}
            pages={pager.pages}
            pageIndex={pager.pageIndex}
            onPage={pager.goToPage}
            isAnswered={(index) => isAnswered(questions[index])}
          />
          <div className={`space-y-5 ${showWarning ? "pointer-events-none opacity-40" : ""}`}>
            {(pager.page?.groups || groups).map((group) => (
              <TakeQuestionBlock
                key={group.id}
                group={group}
                currentIndex={currentIndex}
                answers={answers}
                onSelect={(questionId, value) => {
                  setAnswers((prev) => ({ ...prev, [questionId]: value }));
                  if (value?.dataUrl) keepRecording(questionId, value);
                }}
                onFocus={setCurrentIndex}
                questionRefs={questionRefs}
                readOnly={reviewing}
                speaking={speaking}
              />
            ))}
          </div>
        </section>

        <aside className="w-full shrink-0 lg:sticky lg:top-4 lg:h-[calc(100vh-7rem)] lg:w-[30%] lg:self-start">
          <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
            <p className="text-center text-xs font-bold tracking-[0.14em] text-red-500 uppercase">
              {t("Thời gian còn lại")}
            </p>
            <p
              className={`mt-2 text-center font-mono text-5xl font-black tabular-nums ${
                remaining <= 60 ? "text-red-600" : "text-red-500"
              }`}
            >
              {formatTime(remaining)}
            </p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-red-100">
              <div
                className="h-full rounded-full bg-red-500 transition-all duration-1000"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <p className="mt-3 text-center text-xs font-semibold text-rose-500">
              {t("Cảnh báo: {count} lần", { count: session.me?.violationCount || violation || 0 })}
            </p>
          </div>
          <div className="mt-4 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <QuestionPalette
              questions={questions}
              pages={pager.pages}
              currentIndex={currentIndex}
              isAnswered={isAnswered}
              onSelect={pager.goToQuestion}
              legend={false}
            />
          </div>
        </aside>
      </div>

      <TakeControlBar
        exit={
          reviewing
            ? { label: t("Trang Kết quả thi"), onClick: () => navigate(`/exams/${session.exam.id}/results/${id}`) }
            : { label: t("Thoát bài thi"), onClick: () => setQuitOpen(true), disabled: submitting }
        }
        submit={
          reviewing
            ? { label: t("Quay lại kết quả"), onClick: () => setReviewing(false), tone: "indigo" }
            : { label: t("Nộp bài"), onClick: () => setSubmitOpen(true), disabled: submitting }
        }
        onPrev={() => pager.goToQuestion(currentIndex - 1)}
        onNext={() => pager.goToQuestion(currentIndex + 1)}
        hasPrev={pager.hasPrev}
        hasNext={pager.hasNext}
        status={`${t("Đang xem câu")} ${currentIndex + 1}/${questions.length || 0}${
          current ? ` · ${isAnswered(current) ? t("Đã trả lời") : t("Chưa trả lời")}` : ""
        }`}
      />
      </div>
      <SubmitConfirmDialog
        open={submitOpen && !result}
        pages={pager.pages}
        isAnswered={(index) => isAnswered(questions[index])}
        total={questions.length}
        loading={submitting}
        onCancel={() => setSubmitOpen(false)}
        onConfirm={async () => {
          await submitExam(false);
          setSubmitOpen(false);
        }}
        onJump={(index) => {
          setSubmitOpen(false);
          pager.goToQuestion(index);
        }}
      />
      <ConfirmDialog
        open={quitOpen}
        tone="danger"
        title={t("Thoát bài thi?")}
        message={t("Đây là bài thi thật: thoát bây giờ sẽ nhận 0 điểm và không vào làm lại được.")}
        cancelLabel={t("Tiếp tục làm bài")}
        confirmLabel={t("Xác nhận thoát")}
        loading={submitting}
        onCancel={() => setQuitOpen(false)}
        onConfirm={async () => {
          await submitExam(true);
          setQuitOpen(false);
        }}
      />
    </div>
  );
}

export default LiveExamTaking;
