import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Clock3, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { getExamResult, submitExamReview } from "../../api/resultsApi";
import { featureErrorMessage } from "../../api/featureError";
import { canSubmitDraft, draftCount, draftNumbers, draftPayload } from "../../domain/appealDraft";
import useBatchAppealDraft from "../../hooks/useBatchAppealDraft";
import { formatDateTime } from "../../utils/dateFormat";
import { formatPoints } from "../../utils/scoreFormat";
import ConfirmDialog from "../common/ConfirmDialog";
import ExamReview from "../exams/ExamReview";
import GradingBadge from "../grading/GradingBadge";
import AppealDraftBar from "./AppealDraftBar";
import ReviewRequestModal from "./ReviewRequestModal";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

function WaitingPanel({ title, message, action }) {
  return (
    <div className="mt-5 border border-gg-border bg-gg-panel px-6 py-12 text-center">
      <Clock3 className="mx-auto h-8 w-8 text-amber-500" />
      <h2 className="mt-3 text-xl font-extrabold">{title}</h2>
      <p className="mt-1.5 text-sm text-gg-muted">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

/** Đơn phúc khảo đã gửi và kết quả xử lý của giáo viên. */
function RequestList({ requests, labelOf }) {
  if (!requests.length) return null;
  const submittedAt = requests.reduce(
    (first, row) => (!first || new Date(row.createdAt) < new Date(first) ? row.createdAt : first),
    null
  );
  return (
    <section className="border border-gg-border bg-gg-panel p-5">
      <h2 className="text-base font-extrabold">{t("Đơn phúc khảo của bạn")}</h2>
      <p className="mt-1 text-sm text-gg-muted">
        {t("Đã gửi lúc {time}. Mỗi lượt thi chỉ được phúc khảo một lần.", { time: formatDateTime(submittedAt) })}
      </p>
      <ul className="mt-3 space-y-3">
        {requests.map((request) => {
          const pending = request.status === "pending";
          return (
            <li key={request.id} className="border-t border-gg-border pt-3 text-sm first:border-t-0 first:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold">{labelOf(request.questionId)}</p>
                <GradingBadge
                  tone={pending ? "warning" : "success"}
                  label={pending ? t("Đang chờ xử lý") : t("Đã xử lý")}
                />
              </div>
              <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{request.reason}</p>
              {pending ? null : (
                <div className="gg-tone gg-tone--ok mt-2 px-3 py-2">
                  <p className="gg-tone__label text-xs font-bold tracking-wide uppercase">{t("Kết quả phúc khảo")}</p>
                  <p className="gg-tone__body mt-1">
                    {request.previousScore === request.newScore
                      ? t("Điểm giữ nguyên {newScore}/10.", { newScore: request.newScore })
                      : t("Điểm đổi từ {previousScore} thành {newScore}/10.", { previousScore: request.previousScore, newScore: request.newScore })}
                  </p>
                  {request.response ? (
                    <p className="gg-tone__body mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">
                      {t("Giáo viên phản hồi: {response}", { response: request.response })}
                    </p>
                  ) : null}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Nút của từng câu: thêm vào đơn nháp, sửa / gỡ khi đã thêm, hoặc trạng thái sau khi đã gửi đơn. */
function QuestionAppealAction({ question, number, submitted, requests, reason, onEdit, onRemove }) {
  if (submitted) {
    const request = requests.find((item) => item.questionId === question.id);
    if (!request) return null;
    return (
      <GradingBadge
        tone={request.status === "pending" ? "warning" : "success"}
        label={request.status === "pending" ? t("Đã gửi phúc khảo câu này") : t("Đã phúc khảo câu này")}
      />
    );
  }
  const label = t("câu {number}", { number });
  if (reason === undefined) {
    return (
      <button type="button" onClick={() => onEdit({ questionId: question.id, label })} className="gg-btn px-3 py-1.5 text-xs">
        {t("Đề nghị phúc khảo câu này")}
      </button>
    );
  }
  return (
    <div className="gg-tone gg-tone--warn w-full px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="gg-tone__label text-xs font-bold tracking-wide uppercase">{t("Đã thêm vào đơn phúc khảo")}</p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => onEdit({ questionId: question.id, label, reason })}
            className="gg-tool inline-flex items-center gap-1 px-2 py-1 text-xs font-bold"
          >
            <Pencil className="h-3.5 w-3.5" />
            {t("Sửa lý do")}
          </button>
          <button
            type="button"
            onClick={() => onRemove(question.id)}
            className="gg-tool inline-flex items-center gap-1 px-2 py-1 text-xs font-bold"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t("Gỡ khỏi đơn")}
          </button>
        </div>
      </div>
      <p className="gg-tone__body mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{reason}</p>
    </div>
  );
}

function PublishedResult({ data, examId, sessionId, onSubmitted }) {
  const { participant, questions, reviewRequests, legacy } = data;
  // Máy chủ cũ chưa trả `appeal`: đã có yêu cầu nào là đã dùng quyền phúc khảo
  const submitted = data.appeal ? data.appeal.submitted : reviewRequests.length > 0;
  const appeal = useBatchAppealDraft(sessionId);
  const [editing, setEditing] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const questionIds = useMemo(() => questions.map((question) => question.id), [questions]);
  const answers = Object.fromEntries(questions.map((question) => [question.id, question.studentAnswer]));
  const count = draftCount(appeal.draft, questionIds);
  const numbers = draftNumbers(appeal.draft, questionIds);
  const { clear } = appeal;

  // Đơn đã gửi (ở thẻ khác hoặc trước đây) thì bỏ đơn nháp còn sót
  useEffect(() => {
    if (submitted) clear();
  }, [submitted, clear]);

  const labelOf = (questionId) => {
    if (!questionId) return t("Lý do chung toàn bài");
    const index = questions.findIndex((item) => item.id === questionId);
    return index >= 0 ? t("Câu {value}", { value: index + 1 }) : t("Một câu hỏi");
  };

  const send = async () => {
    if (sending) return;
    setSending(true);
    try {
      const response = await submitExamReview(examId, sessionId, draftPayload(appeal.draft, questionIds));
      toast.success(response.message);
      appeal.clear();
      setConfirmOpen(false);
      await onSubmitted();
    } catch (err) {
      toast.error(featureErrorMessage(err));
      // Đã gửi ở nơi khác: tải lại để khóa phúc khảo
      if (err?.response?.data?.code === "REVIEW_ALREADY_SENT") {
        setConfirmOpen(false);
        await onSubmitted();
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-5 space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-4 border border-gg-border bg-gg-panel p-5">
        <div>
          <p className="text-xs font-bold tracking-wide text-gg-muted uppercase">{t("Điểm tổng kết")}</p>
          <p className="text-5xl font-black tabular-nums">
            {formatPoints(participant.score)}
            <span className="text-xl font-bold text-gg-muted">/{participant.maxScore}</span>
          </p>
          {participant.quit ? (
            <p className="mt-1 text-sm text-rose-600">{t("Bạn đã rời phòng thi trước khi nộp bài.")}</p>
          ) : null}
          {legacy ? (
            <p className="mt-1 text-sm text-gg-muted">{t("Bài này được chấm theo cách tính cũ.")}</p>
          ) : null}
        </div>
        <p className="max-w-xs text-sm text-gg-muted">
          {submitted
            ? t("Bạn đã dùng quyền phúc khảo của lượt thi này.")
            : t("Chọn các câu cần chấm lại rồi gửi cả đơn phúc khảo một lần duy nhất ở cuối trang.")}
        </p>
      </section>

      <RequestList requests={reviewRequests} labelOf={labelOf} />

      <ExamReview
        questions={questions}
        answers={answers}
        result={data.result}
        feedback={data.feedback}
        overallComment={data.overallComment}
        showScores={!legacy}
        isHighlighted={(question) =>
          submitted
            ? reviewRequests.some((item) => item.questionId === question.id && item.status === "pending")
            : appeal.draft.items[question.id] !== undefined
        }
        renderQuestionAction={(question, number) => (
          <QuestionAppealAction
            question={question}
            number={number}
            submitted={submitted}
            requests={reviewRequests}
            reason={appeal.draft.items[question.id]}
            onEdit={setEditing}
            onRemove={appeal.removeItem}
          />
        )}
      />

      {submitted ? null : (
        <AppealDraftBar
          count={count}
          numbers={numbers}
          overall={appeal.draft.overall}
          onOverall={appeal.setOverall}
          canSubmit={canSubmitDraft(appeal.draft, questionIds)}
          sending={sending}
          onSubmit={() => setConfirmOpen(true)}
        />
      )}

      <ReviewRequestModal
        key={editing ? `${editing.questionId}:${editing.reason ? "edit" : "new"}` : "closed"}
        target={editing}
        onClose={() => setEditing(null)}
        onSubmit={appeal.setItem}
      />
      <ConfirmDialog
        open={confirmOpen}
        title={t("Gửi đơn phúc khảo?")}
        message={t("Mỗi lượt thi chỉ được gửi phúc khảo 1 lần duy nhất. Sau khi gửi, bạn không thể thêm câu, sửa lý do hay gửi thêm yêu cầu nào cho lượt thi này.")}
        cancelLabel={t("Xem lại đơn")}
        confirmLabel={t("Gửi phúc khảo")}
        loading={sending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={send}
      >
        <ul className="mt-3 space-y-1 text-left text-sm">
          {count ? <li>{t("Các câu đề nghị chấm lại: {numbers}", { numbers: numbers.join(", ") })}</li> : null}
          {appeal.draft.overall.trim() ? <li>{t("Kèm lý do chung toàn bài")}</li> : null}
        </ul>
      </ConfirmDialog>
    </div>
  );
}

/** Một lượt thi thật của mình: đang chờ chấm, hoặc bảng điểm, nhận xét, đáp án và đơn phúc khảo. */
function AttemptResult({ examId, sessionId, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reloading, setReloading] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getExamResult(examId, sessionId));
      setError("");
    } catch (err) {
      setError(featureErrorMessage(err));
    }
  }, [examId, sessionId]);

  useEffect(() => {
    load();
  }, [load]);

  const reload = async () => {
    setReloading(true);
    await load();
    onChanged?.();
    setReloading(false);
  };

  if (!data) {
    return error ? (
      <p role="alert" className="mt-6 text-sm font-semibold text-rose-600">
        {error}
      </p>
    ) : (
      <ThematicLoader label={t("Đang tải kết quả...")} />
    );
  }

  const submittedAt = data.participant?.submittedAt || data.submittedAt;

  return (
    <>
      <p className="mt-5 text-sm text-gg-muted">
        {t("Mã phòng")}{" "}<span className="font-mono font-bold text-gg-text">{data.session.code}</span>
        {submittedAt ? t(" · Nộp lúc {formatDateTime}", { formatDateTime: formatDateTime(submittedAt) }) : ""}
      </p>

      {error ? (
        <p role="alert" className="mt-3 text-sm font-semibold text-rose-600">
          {error}
        </p>
      ) : null}

      {data.state === "published" ? (
        <PublishedResult data={data} examId={examId} sessionId={sessionId} onSubmitted={reload} />
      ) : data.state === "ongoing" ? (
        <WaitingPanel
          title={t("Đợt thi đang diễn ra")}
          message={t("Hoàn thành và nộp bài trong phòng thi trước khi xem kết quả.")}
          action={
            <Link to={`/live/${data.session.id}/take`} className="gg-btn-primary px-4 py-2 text-sm">
              {t("Vào lại phòng")}
            </Link>
          }
        />
      ) : (
        <WaitingPanel
          title={t("Đang chờ chấm điểm")}
          message={t("Bạn sẽ nhận được thông báo khi giáo viên công bố kết quả.")}
          action={
            <button type="button" onClick={reload} disabled={reloading} className="gg-btn px-4 py-2 text-sm disabled:opacity-50">
              {reloading ? <ThematicLoader size="inline" /> : <RefreshCw className="h-4 w-4" />}
              {t("Tải lại")}
            </button>
          }
        />
      )}
    </>
  );
}

export default AttemptResult;
