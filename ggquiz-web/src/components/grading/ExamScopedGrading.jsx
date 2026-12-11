import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ClipboardPen, RefreshCw } from "lucide-react";
import { listGradingSessions } from "../../api/gradingApi";
import { featureErrorMessage } from "../../api/featureError";
import { SESSION_STATUS } from "../../domain/gradingStatus";
import { formatDateTime } from "../../utils/dateFormat";
import useRevealCurrent from "../../hooks/useRevealCurrent";
import GradingBadge from "./GradingBadge";
import SessionOverview from "./SessionOverview";

// Mở sẵn đợt cần chú ý: đang có phúc khảo, rồi đợt mới nhất có bài nộp
function pickSession(sessions) {
  return (
    sessions.find((item) => item.pendingReviewCount) ||
    sessions.find((item) => item.submittedCount) ||
    sessions[0]
  );
}

function SessionChip({ session, to, active }) {
  const status = SESSION_STATUS[session.gradingStatus] || SESSION_STATUS.pending;
  return (
    <Link
      to={to}
      replace
      aria-current={active ? "true" : undefined}
      className={`min-w-56 shrink-0 border p-3 transition ${
        active ? "border-gg-accent bg-gg-accent/15" : "border-gg-border bg-gg-panel hover:border-gg-accent"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-mono text-base font-bold">{session.code}</span>
        <GradingBadge tone={status.tone} label={status.label} />
      </span>
      <span className="mt-1 block text-xs text-gg-muted">
        {formatDateTime(session.startedAt || session.createdAt)}
      </span>
      <span className="mt-0.5 block text-xs text-gg-muted">
        Đã nộp {session.submittedCount}/{session.participantCount}
        {session.pendingReviewCount ? (
          <span className="font-bold text-rose-600"> · {session.pendingReviewCount} phúc khảo</span>
        ) : null}
      </span>
    </Link>
  );
}

/** Chấm thi trong phạm vi một đề: chọn đợt thi rồi chấm, công bố và xử lý phúc khảo. */
function ExamScopedGrading({ examId, sessionId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const next = await listGradingSessions(examId);
      // Giữ đợt mở sẵn cố định, không nhảy sang đợt khác khi số liệu thay đổi
      setData({ ...next, defaultId: pickSession(next.sessions)?.id });
    } catch (err) {
      setError(featureErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

  const updateSession = useCallback((summary) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            sessions: prev.sessions.map((item) => (item.id === summary.id ? { ...item, ...summary } : item)),
          }
        : prev
    );
  }, []);

  const sessions = data?.sessions || [];
  const selectedId = Number(sessionId) || data?.defaultId;
  const sessionsRef = useRevealCurrent(`${selectedId}:${sessions.length}`);

  return (
    <>
      <Link
        to={`/exams/${examId}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-gg-muted hover:text-gg-text"
      >
        <ArrowLeft className="h-4 w-4" />
        Về đề thi
      </Link>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-600 uppercase">Chấm thi</p>
          <h1 className="mt-1 text-3xl font-extrabold [overflow-wrap:anywhere]">
            {data?.exam.title || "Đề thi"}
          </h1>
          <p className="mt-1 text-sm text-gg-muted">Chỉ gồm các đợt thi của đề này.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            load();
            setReload((value) => value + 1);
          }}
          disabled={loading}
          className="gg-btn px-3 py-2 text-sm disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Tải lại
        </button>
      </div>

      {error ? (
        <p role="alert" className="mt-8 text-sm font-semibold text-rose-600">
          {error}
        </p>
      ) : null}
      {!data && !error ? <p className="mt-8 text-sm text-gg-muted">Đang tải đợt thi...</p> : null}

      {data && !sessions.length ? (
        <div className="mt-8 border border-dashed border-gg-border px-6 py-14 text-center">
          <ClipboardPen className="mx-auto h-8 w-8 text-gg-muted" />
          <p className="mt-3 font-bold">Đề này chưa tổ chức đợt thi nào</p>
          <p className="mt-1 text-sm text-gg-muted">Bấm “Tổ chức thi” ở trang đề thi để tạo phòng thi.</p>
          <Link to={`/exams/${examId}`} className="gg-btn mt-4 px-4 py-2 text-sm">
            Đến trang đề thi
          </Link>
        </div>
      ) : null}

      {sessions.length > 1 ? (
        <nav ref={sessionsRef} aria-label="Các đợt thi của đề" className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {sessions.map((item) => (
            <SessionChip
              key={item.id}
              session={item}
              to={`/exams/${examId}/grading/${item.id}`}
              active={item.id === selectedId}
            />
          ))}
        </nav>
      ) : null}

      {data && selectedId ? (
        <SessionOverview
          key={`${selectedId}-${reload}`}
          examId={examId}
          sessionId={selectedId}
          onChange={updateSession}
        />
      ) : null}
    </>
  );
}

export default ExamScopedGrading;
