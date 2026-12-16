import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ClipboardPen,
  Copy,
  Crown,
  Play,
  ShieldAlert,
  Square,
  Users,
  WifiOff,
  XCircle,
} from "lucide-react";
import api, { getApiErrorMessage, getStoredUser } from "../../api/client";
import UserIdentityBadge from "../../components/profile/UserIdentityBadge";
import ShareButton from "../../components/share/ShareButton";
import { formatPoints } from "../../utils/scoreFormat";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";
import ThematicLoader from "../../components/common/ThematicLoader";
import BackButton from "../../components/common/BackButton";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { guardStateOf, liveExamBlocks } from "../../domain/liveExamGuards";
import { proctorReasonLabel } from "../../components/exams/take/proctorLabels";
import useLeaveGuard from "../../hooks/useLeaveGuard";
import { clearAway, markAway } from "../../utils/proctorAway";

// Lời giải thích khi nút bị khóa (khóa theo domain/liveExamGuards.js)
const BLOCK_HINTS = {
  start: {
    NO_CANDIDATES: () => t("Chưa có thí sinh nào trong phòng. Chờ ít nhất một thí sinh vào phòng rồi mới bắt đầu tính giờ."),
    RUNNING: () => t("Kỳ thi đang tính giờ."),
    ENDED: () => t("Kỳ thi đã kết thúc."),
  },
  end: {
    NOT_STARTED: () => t("Kỳ thi chưa bắt đầu tính giờ."),
    PENDING_SUBMISSIONS: () =>
      t("Chỉ kết thúc được khi mọi thí sinh đã nộp bài hoặc hết giờ làm bài. Hết giờ, hệ thống tự kết thúc và thu bài."),
    ENDED: () => t("Kỳ thi đã kết thúc."),
  },
};
const hintOf = (action, reason) => (reason ? BLOCK_HINTS[action]?.[reason]?.() || "" : "");

const STATUS_META = {
  waiting: { get label() { return t("Chờ bắt đầu"); }, className: "bg-slate-100 text-slate-600" },
  in_progress: { get label() { return t("Đang làm bài"); }, className: "bg-blue-50 text-blue-700" },
  disconnected: { get label() { return t("Đang mất kết nối"); }, className: "bg-amber-50 text-amber-700" },
  submitted: { get label() { return t("Đã nộp bài"); }, className: "bg-emerald-50 text-emerald-700" },
  pending_grade: { get label() { return t("Chờ chấm thi"); }, className: "bg-amber-100 text-amber-800" },
  published: { get label() { return t("Đã công bố"); }, className: "bg-emerald-100 text-emerald-800" },
  quit: { get label() { return t("Bỏ cuộc"); }, className: "bg-rose-50 text-rose-700" },
};

const FINISHED = ["submitted", "quit"];

function formatTime(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.waiting;
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${meta.className}`}>
      {meta.label}
    </span>
  );
}

/** Số cảnh báo, và lúc đang thi: đề đang bị khóa (thanh bên AI...) hoặc lý do cảnh báo gần nhất. */
function ProctorCell({ row }) {
  const proctor = row.proctor;
  return (
    <div className="min-w-36">
      <p className={`font-semibold ${row.violationCount ? "text-rose-600" : "text-gg-muted"}`}>
        {t("{count} cảnh báo", { count: row.violationCount || 0 })}
      </p>
      {proctor?.lock ? (
        <p className="gg-tone gg-tone--danger gg-tone--chip mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs" role="status">
          <ShieldAlert className="h-3.5 w-3.5" />
          {t("Đang khóa đề: {reason}", { reason: proctorReasonLabel(proctor.lock) })}
        </p>
      ) : proctor?.lastReason ? (
        <p className="mt-0.5 text-xs text-gg-muted">
          {t("Gần nhất: {reason}", { reason: proctorReasonLabel(proctor.lastReason) })}
        </p>
      ) : null}
    </div>
  );
}

function rowStatus(row) {
  if (row.status === "quit") return "quit";
  if (row.published) return "published";
  if (row.needsGrading) return "pending_grade";
  return row.status;
}

function LiveExamHost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [confirm, setConfirm] = useState(null); // "end" | "cancel"
  // Đường dẫn giám thị muốn chuyển tới khi kỳ thi đang tính giờ (chờ xác nhận rời phòng)
  const [leaveTo, setLeaveTo] = useState("");
  const sessionRef = useRef(null);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  // Vào trang quản lý phòng là đã quay lại: thôi nhắc. Rời trang khi phòng còn đang thi (kể cả nút lùi
  // của trình duyệt) thì bộ theo dõi toàn cục nhắc quay lại mỗi 5 phút.
  useEffect(() => {
    clearAway(id);
    return () => {
      const current = sessionRef.current;
      if (current?.status === "live" && current.isHost) {
        markAway({ sessionId: current.id, userId: getStoredUser()?.id ?? null, examTitle: current.exam?.title, code: current.code });
      }
    };
  }, [id]);

  const isLive = session?.status === "live" && Boolean(session?.isHost);
  useLeaveGuard(isLive, setLeaveTo);
  const examPath = session?.exam?.id ? `/exams/${session.exam.id}` : "/practice-tests";
  const leaveRoom = () => (isLive ? setLeaveTo(examPath) : navigate(examPath));

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const { data } = await api.get(`/live-exams/${id}`);
        if (!cancelled) {
          setSession(data.session);
          setError("");
        }
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err));
      }
    };
    tick();
    const timer = setInterval(tick, 2500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id]);

  const leaderboard = useMemo(() => {
    const rows = [...(session?.participants || [])];
    return rows.sort((a, b) => {
      const scoreA = a.score ?? -1;
      const scoreB = b.score ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return String(a.displayName).localeCompare(String(b.displayName), "vi");
    });
  }, [session]);

  const copyCode = async () => {
    if (!session?.code) return;
    try {
      await navigator.clipboard.writeText(session.code);
      toast.success(t("Đã sao chép mã phòng thi."));
    } catch {
      toast.error(t("Không thể sao chép. Hãy chọn mã rồi Ctrl+C."));
    }
  };

  const handleStart = async () => {
    if (busy) return;
    setBusy("start");
    try {
      const { data } = await api.post(`/live-exams/${id}/start`);
      setSession(data.session);
      toast.success(t("Đã bắt đầu tính giờ."));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const handleEnd = async () => {
    if (busy) return;
    setBusy("end");
    try {
      const { data } = await api.post(`/live-exams/${id}/end`);
      setSession(data.session);
      toast.success(t("Đã kết thúc kỳ thi."));
      setConfirm(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const handleCancel = async () => {
    if (busy) return;
    setBusy("cancel");
    try {
      await api.delete(`/live-exams/${id}`);
      toast.success(t("Đã hủy phòng thi."));
      navigate(session?.exam?.id ? `/exams/${session.exam.id}` : "/practice-tests", { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setBusy("");
    }
  };

  if (error && !session) {
    return (
      <div className="px-6 py-16 text-center">
        <p className="text-sm text-rose-600">{error}</p>
        <button
          type="button"
          onClick={() => navigate("/practice-tests")}
          className="mt-4 text-sm font-semibold text-purple-700"
        >
          {t("Quay lại bí kíp")}
        </button>
      </div>
    );
  }

  if (!session) {
    return (
      <ThematicLoader size="page" label={t("Đang tải phòng thi...")} />
    );
  }

  const ended = session.status === "ended";
  const live = session.status === "live";
  const lobby = !live && !ended;
  const blocks = liveExamBlocks(guardStateOf(session));
  const controlHint = lobby ? hintOf("start", blocks.start) : live ? hintOf("end", blocks.end) : "";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <BackButton onClick={leaveRoom} label={t("Rời phòng thi")} className="mb-3" />
            <p className="text-xs font-bold tracking-[0.16em] text-indigo-600 uppercase">
              {t("Tổ chức thi")}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {session.exam?.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {[
                gradeLabel(session.exam?.grade),
                t("{count} phút", { count: session.durationMinutes }),
                t("{questionCount} câu", { questionCount: session.exam?.questionCount || 0 }),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:mt-9">
            <Link to={`/exams/${session.exam?.id}/grading/${id}`} className="gg-btn px-4 py-2 text-sm">
              <ClipboardPen className="h-4 w-4" />
              {t("Chấm thi")}
            </Link>
          </div>
        </div>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="gg-hero p-6">
            <p className="gg-hero__eyebrow text-xs font-bold tracking-[0.18em] uppercase">
              {t("Mã kết nối")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="font-mono text-5xl font-black tracking-[0.2em] text-[var(--gg-hero-text)] select-all">
                {session.code}
              </p>
              <button
                type="button"
                onClick={copyCode}
                className="gg-btn px-3 py-2 text-sm"
              >
                <Copy className="h-4 w-4" />
                Copy
              </button>
              {ended ? null : (
                <ShareButton
                  type="liveexam"
                  resourceId={session.id}
                  linkKey={session.code}
                  title={session.exam?.title}
                  className="gg-btn px-3 py-2 text-sm"
                />
              )}
            </div>
            <p className="gg-hero__muted mt-3 text-sm leading-relaxed">
              {t("Gửi mã này cho học sinh. Họ bấm “Vào phòng thi” ở thanh trên cùng hoặc trang Bí kíp luyện rồng để tham gia.")}
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-800">{t("Điều khiển")}</p>
              <StatusBadge
                status={ended ? "submitted" : live ? "in_progress" : "waiting"}
              />
            </div>
            <p className="mt-4 text-center font-mono text-4xl font-black text-slate-900 tabular-nums">
              {formatTime(session.remainingSeconds || 0)}
            </p>
            <p className="mt-1 text-center text-xs text-slate-400">
              {live ? t("Đang tính giờ") : ended ? t("Kỳ thi đã kết thúc") : t("Chưa bắt đầu")}
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {/* Nút bị khóa không nhận chuột ở mọi trình duyệt: đặt lời giải thích lên khung bọc */}
              <span title={hintOf("start", blocks.start) || undefined} className="grid">
                <button
                  type="button"
                  onClick={handleStart}
                  disabled={Boolean(busy) || Boolean(blocks.start)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === "start" ? <ThematicLoader size="inline" /> : <Play className="h-4 w-4" />}
                  {busy === "start" ? t("Đang bắt đầu...") : t("Bắt đầu tính giờ")}
                </button>
              </span>
              {lobby ? (
                <button
                  type="button"
                  onClick={() => setConfirm("cancel")}
                  disabled={Boolean(busy)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {busy === "cancel" ? <ThematicLoader size="inline" /> : <XCircle className="h-4 w-4" />}
                  {busy === "cancel" ? t("Đang hủy...") : t("Hủy phòng thi")}
                </button>
              ) : (
                <span title={hintOf("end", blocks.end) || undefined} className="grid">
                  <button
                    type="button"
                    onClick={() => setConfirm("end")}
                    disabled={Boolean(busy) || Boolean(blocks.end)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {busy === "end" ? <ThematicLoader size="inline" /> : <Square className="h-4 w-4" />}
                    {busy === "end" ? t("Đang kết thúc...") : t("Kết thúc bài thi")}
                  </button>
                </span>
              )}
            </div>
            {controlHint ? (
              <p className="mt-3 text-center text-xs leading-relaxed text-slate-500" role="status">
                {controlHint}
              </p>
            ) : null}
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: t("Thí sinh"), value: session.stats?.total || 0, icon: Users },
            { label: t("Đang làm"), value: session.stats?.inProgress || 0, icon: WifiOff },
            { label: t("Đã nộp"), value: session.stats?.submitted || 0, icon: CheckCircle2 },
            { label: t("Chờ chấm"), value: session.stats?.pendingGrade || 0, icon: Crown },
            { label: t("Cảnh báo"), value: session.stats?.violations || 0, icon: WifiOff },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm"
            >
              <p className="text-xs font-semibold text-slate-400 uppercase">{item.label}</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{item.value}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-extrabold text-slate-900">
              {ended ? t("Bảng điểm tổng sắp") : t("Giám sát trực tiếp")}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold tracking-wide text-slate-500 uppercase">
                <tr>
                  {ended ? <th className="px-5 py-3">{t("Hạng")}</th> : null}
                  <th className="px-5 py-3">{t("Thí sinh")}</th>
                  <th className="px-5 py-3">{t("Trạng thái")}</th>
                  <th className="px-5 py-3">{t("Cảnh báo gian lận")}</th>
                  <th className="px-5 py-3">{t("Điểm")}</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.length === 0 ? (
                  <tr>
                    <td colSpan={ended ? 5 : 4} className="px-5 py-10 text-center text-slate-400">
                      {t("Chưa có thí sinh nào vào phòng.")}
                    </td>
                  </tr>
                ) : (
                  leaderboard.map((row, index) => (
                    <tr key={row.id} className="border-t border-slate-100">
                      {ended ? (
                        <td className="px-5 py-3 font-black text-slate-400">#{index + 1}</td>
                      ) : null}
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => {
                            const sheet = `/exams/${session.exam?.id}/grading/${id}/${row.id}`;
                            if (isLive) setLeaveTo(sheet);
                            else navigate(sheet);
                          }}
                          disabled={!FINISHED.includes(row.status)}
                          title={FINISHED.includes(row.status) ? t("Chấm bài") : t("Thí sinh chưa nộp bài")}
                          className="hover:underline disabled:cursor-default disabled:no-underline"
                        >
                          <UserIdentityBadge user={row} avatar />
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={rowStatus(row)} />
                      </td>
                      <td className="px-5 py-3">
                        <ProctorCell row={row} />
                      </td>
                      <td className="px-5 py-3 font-bold text-slate-800 tabular-nums">
                        {row.score == null ? "—" : `${formatPoints(row.score)}/${row.maxScore ?? 10}`}
                        {row.needsGrading && row.autoCount ? (
                          <span className="block text-xs font-medium text-slate-500">
                            {t("Tạm tính · đúng {correctCount}/{autoCount} câu", { correctCount: row.correctCount, autoCount: row.autoCount })}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <ConfirmDialog
        open={Boolean(leaveTo)}
        tone="danger"
        title={t("Rời phòng thi khi thí sinh đang làm bài?")}
        message={t("Kỳ thi đang tính giờ. Giám thị không nên rời vị trí coi thi khi thí sinh đang làm bài: bạn sẽ không thấy kịp cảnh báo gian lận và trạng thái nộp bài. Nếu vẫn rời đi, GGQuiz sẽ nhắc bạn quay lại phòng mỗi 5 phút cho tới khi kỳ thi kết thúc.")}
        cancelLabel={t("Ở lại phòng thi")}
        confirmLabel={t("Vẫn rời đi")}
        onCancel={() => setLeaveTo("")}
        onConfirm={() => {
          const target = leaveTo;
          setLeaveTo("");
          markAway({ sessionId: session.id, userId: getStoredUser()?.id ?? null, examTitle: session.exam?.title, code: session.code });
          navigate(target);
        }}
      />
      <ConfirmDialog
        open={confirm === "end"}
        title={t("Kết thúc bài thi?")}
        message={
          (session.remainingSeconds || 0) > 0
            ? t("Mọi thí sinh đã nộp bài. Kết thúc kỳ thi để đóng phòng và bắt đầu chấm thi.")
            : t("Đã hết giờ làm bài. Bài của thí sinh chưa nộp sẽ được thu như hiện có.")
        }
        cancelLabel={t("Để sau")}
        confirmLabel={t("Kết thúc bài thi")}
        loading={busy === "end"}
        onCancel={() => setConfirm(null)}
        onConfirm={handleEnd}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        tone="danger"
        title={t("Hủy phòng thi?")}
        message={t("Phòng thi mã {code} sẽ bị xóa và mã không dùng được nữa. Thí sinh đang chờ ({count}) sẽ được báo phòng đã đóng.", {
          code: session.code,
          count: session.stats?.total || 0,
        })}
        cancelLabel={t("Giữ phòng thi")}
        confirmLabel={t("Hủy phòng thi")}
        loading={busy === "cancel"}
        onCancel={() => setConfirm(null)}
        onConfirm={handleCancel}
      />
    </div>
  );
}

export default LiveExamHost;
