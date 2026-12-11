import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { listExamResults } from "../../api/resultsApi";
import { featureErrorMessage } from "../../api/featureError";
import JoinExamButton from "../../components/exams/JoinExamButton";
import GradingBadge from "../../components/grading/GradingBadge";
import AttemptResult from "../../components/results/AttemptResult";
import { formatDateTime } from "../../utils/dateFormat";
import { formatPoints } from "../../utils/scoreFormat";
import useRevealCurrent from "../../hooks/useRevealCurrent";

const STATES = {
  ongoing: { label: "Đang diễn ra", tone: "info" },
  pending: { label: "Chờ chấm điểm", tone: "warning" },
  published: { label: "Đã công bố điểm", tone: "success" },
};

function AttemptChip({ attempt, number, to, active }) {
  const state = STATES[attempt.state] || STATES.pending;
  return (
    <Link
      to={to}
      replace
      aria-current={active ? "true" : undefined}
      className={`min-w-52 shrink-0 border p-3 transition ${
        active ? "border-gg-accent bg-gg-accent/15" : "border-gg-border bg-gg-panel hover:border-gg-accent"
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-bold">Lượt {number}</span>
        <GradingBadge tone={state.tone} label={state.label} />
      </span>
      <span className="mt-1 block text-xs text-gg-muted">
        {formatDateTime(attempt.takenAt)} · {attempt.code}
      </span>
      <span className="mt-0.5 block text-sm font-black tabular-nums">
        {attempt.state === "published" ? `${formatPoints(attempt.score)}/${attempt.maxScore}` : "—"}
        {attempt.pendingReviews ? (
          <span className="ml-2 text-xs font-semibold text-amber-600">đang phúc khảo</span>
        ) : null}
      </span>
    </Link>
  );
}

/** Kết quả thi thật của chính mình trong một đề. */
function ResultsOfExam({ examId, sessionId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await listExamResults(examId));
      setError("");
    } catch (err) {
      setError(featureErrorMessage(err));
    }
  }, [examId]);

  useEffect(() => {
    load();
  }, [load]);

  const results = data?.results || [];
  // Mặc định mở lượt thi gần nhất
  const selectedId = Number(sessionId) || results[0]?.sessionId;
  const attemptsRef = useRevealCurrent(`${selectedId}:${results.length}`);
  const backTo = data?.exam.canView ? `/exams/${examId}` : "/practice-tests";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 text-gg-text sm:px-8">
      <Link to={backTo} className="inline-flex items-center gap-1 text-sm font-semibold text-gg-muted hover:text-gg-text">
        <ArrowLeft className="h-4 w-4" />
        {data?.exam.canView ? "Về đề thi" : "Trang Đề thi"}
      </Link>

      <p className="mt-3 text-xs font-bold tracking-[0.16em] text-indigo-600 uppercase">Kết quả thi</p>
      <h1 className="mt-1 text-3xl font-extrabold [overflow-wrap:anywhere]">{data?.exam.title || "Đề thi"}</h1>
      <p className="mt-1 text-sm text-gg-muted">
        {data?.exam.grade ? `${data.exam.grade} · ` : ""}Chỉ gồm các lượt thi thật của bạn ở đề này.
      </p>

      {error ? (
        <p role="alert" className="mt-8 text-sm font-semibold text-rose-600">
          {error}
        </p>
      ) : null}
      {!data && !error ? <p className="mt-8 text-sm text-gg-muted">Đang tải kết quả...</p> : null}

      {data && !results.length ? (
        <div className="mt-8 border border-dashed border-gg-border px-6 py-14 text-center">
          <ClipboardList className="mx-auto h-8 w-8 text-gg-muted" />
          <p className="mt-3 font-bold">Bạn chưa dự kỳ thi thật nào của đề này</p>
          <p className="mt-1 mb-4 text-sm text-gg-muted">Nhập mã phòng do giáo viên cấp để vào thi.</p>
          <JoinExamButton className="py-1.5 pr-4" />
        </div>
      ) : null}

      {results.length > 1 ? (
        <nav ref={attemptsRef} aria-label="Các lượt thi" className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {results.map((attempt, index) => (
            <AttemptChip
              key={attempt.sessionId}
              attempt={attempt}
              number={results.length - index}
              to={`/exams/${examId}/results/${attempt.sessionId}`}
              active={attempt.sessionId === selectedId}
            />
          ))}
        </nav>
      ) : null}

      {data && selectedId ? (
        <AttemptResult key={selectedId} examId={examId} sessionId={selectedId} onChanged={load} />
      ) : null}
    </div>
  );
}

function ExamResultsPage() {
  const { id, sessionId } = useParams();
  return <ResultsOfExam key={id} examId={id} sessionId={sessionId} />;
}

export default ExamResultsPage;
