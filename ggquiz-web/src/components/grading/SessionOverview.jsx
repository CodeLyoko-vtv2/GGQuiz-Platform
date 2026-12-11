import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Megaphone } from "lucide-react";
import { getGradingSession, publishGradingSession } from "../../api/gradingApi";
import { featureErrorMessage } from "../../api/featureError";
import { SESSION_STATUS } from "../../domain/gradingStatus";
import { formatDateTime } from "../../utils/dateFormat";
import { formatPoints } from "../../utils/scoreFormat";
import ConfirmModal from "../common/ConfirmModal";
import UserIdentityBadge from "../profile/UserIdentityBadge";
import GradingBadge from "./GradingBadge";

// Phòng còn mở thì thí sinh vẫn đang nộp bài, tự làm mới danh sách
const POLL_MS = 10000;

function participantBadge(row) {
  if (!row.finished) {
    if (row.status === "disconnected") return { tone: "warning", label: "Mất kết nối" };
    if (row.status === "waiting") return { tone: "neutral", label: "Chờ bắt đầu" };
    return { tone: "info", label: "Đang làm bài" };
  }
  if (row.published) return { tone: "success", label: "Đã công bố" };
  if (row.status === "quit") return { tone: "danger", label: "Bỏ cuộc" };
  if (row.pendingCount) return { tone: "warning", label: "Chờ chấm" };
  return { tone: "accent", label: "Đã chấm xong" };
}

function ParticipantRow({ row, sheetPath, highlighted }) {
  const badge = participantBadge(row);
  return (
    <tr className={`border-t border-gg-border ${highlighted ? "bg-amber-50 dark:bg-amber-500/10" : ""}`}>
      <th scope="row" className="px-4 py-3 text-left">
        <UserIdentityBadge user={row} />
        <span className="block text-xs font-medium text-gg-muted">
          {row.finished ? `Nộp lúc ${formatDateTime(row.submittedAt)}` : ""}
          {row.violationCount ? ` · ${row.violationCount} cảnh báo` : ""}
        </span>
      </th>
      <td className="px-3 py-3">
        <div className="flex flex-wrap gap-1">
          <GradingBadge tone={badge.tone} label={badge.label} />
          {row.pendingReviews ? <GradingBadge tone="danger" label="Cần phúc khảo" /> : null}
        </div>
      </td>
      <td className="px-3 py-3 text-right tabular-nums">
        {row.autoScore === null || !row.autoCount ? "—" : formatPoints(row.autoScore)}
        {row.finished && row.autoCount ? (
          <span className="block text-xs text-gg-muted">
            đúng {row.correctCount}/{row.autoCount} câu
          </span>
        ) : null}
      </td>
      <td className="px-3 py-3 text-right tabular-nums">
        {row.manualScore === null || !row.manualCount ? "—" : formatPoints(row.manualScore)}
        {row.finished && row.pendingCount ? (
          <span className="block text-xs font-semibold text-amber-600">còn {row.pendingCount} câu</span>
        ) : null}
      </td>
      <td className="px-3 py-3 text-right font-black tabular-nums">
        {row.total === null ? "—" : formatPoints(row.total)}
        {row.total !== null && row.maxScore !== 10 ? `/${row.maxScore}` : ""}
        {row.finished && !row.published ? (
          <span className="block text-xs font-medium text-gg-muted">tạm tính</span>
        ) : null}
      </td>
      <td className="px-4 py-3 text-right">
        {row.finished ? (
          <Link to={sheetPath} className="gg-btn px-3 py-1.5 text-xs whitespace-nowrap">
            {row.pendingReviews ? "Phúc khảo" : row.published ? "Xem bài" : "Chấm bài"}
          </Link>
        ) : null}
      </td>
    </tr>
  );
}

/**
 * Danh sách thí sinh của một đợt thi: chấm bài, công bố kết quả, xử lý phúc khảo.
 * `onChange(session)` báo lại số liệu mới để thanh chọn đợt thi cập nhật theo.
 */
function SessionOverview({ examId, sessionId, onChange }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [incompleteIds, setIncompleteIds] = useState([]);
  // Câu trả lời đến muộn của lần tải cũ không được đè lên dữ liệu mới
  const latestRequest = useRef(0);

  const apply = useCallback(
    (next) => {
      setData(next);
      onChange?.(next.session);
    },
    [onChange]
  );

  const load = useCallback(async () => {
    const request = (latestRequest.current += 1);
    try {
      const next = await getGradingSession(examId, sessionId);
      if (request !== latestRequest.current) return;
      apply(next);
      setError("");
    } catch (err) {
      if (request === latestRequest.current) setError(featureErrorMessage(err));
    }
  }, [examId, sessionId, apply]);

  useEffect(() => {
    load();
  }, [load]);

  const status = data?.session.status;
  useEffect(() => {
    if (status !== "lobby" && status !== "live") return undefined;
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [status, load]);

  const publish = async () => {
    setPublishing(true);
    try {
      const next = await publishGradingSession(examId, sessionId);
      latestRequest.current += 1;
      apply(next);
      setIncompleteIds([]);
      toast.success(next.message);
    } catch (err) {
      setIncompleteIds(err.response?.data?.incompleteIds || []);
      toast.error(featureErrorMessage(err));
    } finally {
      setPublishing(false);
      setConfirmOpen(false);
    }
  };

  if (!data) {
    return error ? (
      <p role="alert" className="mt-6 text-sm font-semibold text-rose-600">
        {error}
      </p>
    ) : (
      <p className="mt-6 text-sm text-gg-muted">Đang tải đợt thi...</p>
    );
  }

  const { session, participants } = data;
  const badge = SESSION_STATUS[session.gradingStatus] || SESSION_STATUS.pending;
  const ended = session.status === "ended";
  const unpublished = participants.filter((row) => row.finished && !row.published);
  const ungraded = unpublished.filter((row) => row.pendingCount).length;
  const canPublish = ended && unpublished.length > 0;

  return (
    <section className="mt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold">
              Đợt thi <span className="font-mono">{session.code}</span>
            </h2>
            <GradingBadge tone={badge.tone} label={badge.label} />
            {session.pendingReviewCount ? (
              <GradingBadge tone="danger" label={`Cần phúc khảo: ${session.pendingReviewCount}`} />
            ) : null}
          </div>
          <p className="mt-1 text-sm text-gg-muted">
            {formatDateTime(session.startedAt || session.createdAt)} · {session.durationMinutes} phút ·{" "}
            {session.submittedCount}/{session.participantCount} đã nộp
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {ended ? null : (
            <Link to={`/live/${session.id}`} className="gg-btn px-4 py-2 text-sm">
              Quản lý phòng
            </Link>
          )}
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={!canPublish || publishing}
            className="gg-btn-primary px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Megaphone className="h-4 w-4" />
            Công bố kết quả
          </button>
        </div>
      </div>

      {!ended ? (
        <p className="mt-4 border border-gg-border px-4 py-2.5 text-sm text-gg-muted">
          Phòng thi chưa kết thúc. Bạn có thể chấm bài đã nộp, và công bố sau khi kết thúc đợt thi.
        </p>
      ) : ungraded ? (
        <p className="mt-4 border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          Còn {ungraded} bài chưa chấm xong phần tự luận. Cần chấm đủ trước khi công bố.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-semibold text-rose-600">
          {error}
        </p>
      ) : null}

      <div className="mt-4 overflow-x-auto border border-gg-border bg-gg-panel">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">Thí sinh và điểm của đợt thi</caption>
          <thead>
            <tr className="text-xs font-bold tracking-wide text-gg-muted uppercase">
              <th scope="col" className="px-4 py-3 text-left">Thí sinh</th>
              <th scope="col" className="px-3 py-3 text-left">Trạng thái</th>
              <th scope="col" className="px-3 py-3 text-right">Trắc nghiệm</th>
              <th scope="col" className="px-3 py-3 text-right">Tự luận</th>
              <th scope="col" className="px-3 py-3 text-right">Tổng /10</th>
              <th scope="col" className="px-4 py-3">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {participants.length ? (
              participants.map((row) => (
                <ParticipantRow
                  key={row.id}
                  row={row}
                  sheetPath={`/exams/${examId}/grading/${session.id}/${row.id}`}
                  highlighted={incompleteIds.includes(row.id)}
                />
              ))
            ) : (
              <tr className="border-t border-gg-border">
                <td colSpan={6} className="px-4 py-10 text-center text-gg-muted">
                  Chưa có thí sinh nào vào phòng.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Công bố kết quả?"
        message={`Công bố điểm cho ${unpublished.length} thí sinh và gửi thông báo cho họ.\nSau khi công bố, điểm bị khóa; chỉ chấm lại được khi thí sinh gửi yêu cầu phúc khảo.`}
        confirmLabel="Công bố"
        loading={publishing}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={publish}
      />
    </section>
  );
}

export default SessionOverview;
