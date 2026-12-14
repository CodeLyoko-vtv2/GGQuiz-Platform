import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ClipboardPen,
  Copy,
  Crown,
  Play,
  Square,
  Users,
  WifiOff,
} from "lucide-react";
import api, { getApiErrorMessage } from "../../api/client";
import UserIdentityBadge from "../../components/profile/UserIdentityBadge";
import ShareButton from "../../components/share/ShareButton";
import { formatPoints } from "../../utils/scoreFormat";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";
import ThematicLoader from "../../components/common/ThematicLoader";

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
    if (!window.confirm(t("Kết thúc kỳ thi và buộc mọi thí sinh nộp bài?"))) return;
    setBusy("end");
    try {
      const { data } = await api.post(`/live-exams/${id}/end`);
      setSession(data.session);
      toast.success(t("Đã kết thúc kỳ thi."));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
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

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-indigo-600 uppercase">
              {t("Tổ chức thi")}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {session.exam?.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {t("{grade} · {durationMinutes} phút ·", { grade: gradeLabel(session.exam?.grade), durationMinutes: session.durationMinutes })}{" "}
              {session.exam?.questionCount || 0}{" "}{t("câu")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={`/exams/${session.exam?.id}/grading/${id}`} className="gg-btn px-4 py-2 text-sm">
              <ClipboardPen className="h-4 w-4" />
              {t("Chấm thi")}
            </Link>
            <Link
              to={`/exams/${session.exam?.id}`}
              className="text-sm font-semibold text-slate-500 hover:text-slate-800"
            >
              {t("← Về chi tiết bí kíp")}
            </Link>
          </div>
        </div>

        <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
          <div className="gg-hero p-6">
            <p className="text-xs font-bold tracking-[0.18em] text-indigo-100 uppercase">
              {t("Mã kết nối")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="font-mono text-5xl font-black tracking-[0.2em]">
                {session.code}
              </p>
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-bold hover:bg-white/25"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-bold hover:bg-white/25"
                />
              )}
            </div>
            <p className="mt-3 text-sm text-indigo-100">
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
              <button
                type="button"
                onClick={handleStart}
                disabled={busy || live || ended}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy === "start" ? <ThematicLoader size="inline" /> : <Play className="h-4 w-4" />}
                {busy === "start" ? t("Đang bắt đầu...") : t("Bắt đầu tính giờ")}
              </button>
              <button
                type="button"
                onClick={handleEnd}
                disabled={busy || ended}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy === "end" ? <ThematicLoader size="inline" /> : <Square className="h-4 w-4" />}
                {busy === "end" ? t("Đang kết thúc...") : t("Kết thúc bài thi")}
              </button>
            </div>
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
                          onClick={() => navigate(`/exams/${session.exam?.id}/grading/${id}/${row.id}`)}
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
                      <td className="px-5 py-3 font-semibold text-rose-600">
                        {row.violationCount || 0}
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
    </div>
  );
}

export default LiveExamHost;
