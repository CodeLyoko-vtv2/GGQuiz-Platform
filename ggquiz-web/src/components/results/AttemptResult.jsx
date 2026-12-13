import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Clock3, MessageSquareWarning } from "lucide-react";
import { getExamResult, requestExamReview } from "../../api/resultsApi";
import { featureErrorMessage } from "../../api/featureError";
import { formatDateTime } from "../../utils/dateFormat";
import { formatPoints } from "../../utils/scoreFormat";
import ExamReview from "../exams/ExamReview";
import GradingBadge from "../grading/GradingBadge";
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

function RequestList({ requests, labelOf }) {
  if (!requests.length) return null;
  return (
    <section className="border border-gg-border bg-gg-panel p-5">
      <h2 className="text-base font-extrabold">{t("Yêu cầu phúc khảo của bạn")}</h2>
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
                <span className="text-xs text-gg-muted">{formatDateTime(request.createdAt)}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{request.reason}</p>
              {pending ? null : (
                <div className="mt-1.5 text-gg-muted">
                  <p>
                    {request.previousScore === request.newScore
                      ? t("Điểm giữ nguyên {newScore}/10.", { newScore: request.newScore })
                      : t("Điểm đổi từ {previousScore} thành {newScore}/10.", { previousScore: request.previousScore, newScore: request.newScore })}
                  </p>
                  {request.response ? (
                    <p className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere]">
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

function PublishedResult({ data, onRequest }) {
  const { participant, questions, reviewRequests, legacy } = data;
  const pendingFor = (questionId) =>
    reviewRequests.some((item) => item.status === "pending" && item.questionId === questionId);
  const labelOf = (questionId) => {
    if (!questionId) return t("Toàn bài");
    const index = questions.findIndex((item) => item.id === questionId);
    return index >= 0 ? t("Câu {value}", { value: index + 1 }) : t("Một câu hỏi");
  };
  const answers = Object.fromEntries(questions.map((question) => [question.id, question.studentAnswer]));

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
        <button
          type="button"
          onClick={() => onRequest({ questionId: null, label: t("toàn bài") })}
          disabled={pendingFor(null)}
          className="gg-btn px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MessageSquareWarning className="h-4 w-4" />
          {pendingFor(null) ? t("Đã gửi phúc khảo") : t("Gửi yêu cầu phúc khảo")}
        </button>
      </section>

      <RequestList requests={reviewRequests} labelOf={labelOf} />

      <ExamReview
        questions={questions}
        answers={answers}
        result={data.result}
        feedback={data.feedback}
        overallComment={data.overallComment}
        showScores={!legacy}
        renderQuestionAction={(question, number) =>
          pendingFor(question.id) ? (
            <GradingBadge tone="warning" label={t("Đã gửi phúc khảo câu này")} />
          ) : (
            <button
              type="button"
              onClick={() => onRequest({ questionId: question.id, label: t("câu {number}", { number }) })}
              className="gg-btn px-3 py-1.5 text-xs"
            >
              {t("Phúc khảo câu này")}
            </button>
          )
        }
      />
    </div>
  );
}

/** Một lượt thi thật của mình: đang chờ chấm, hoặc bảng điểm, nhận xét, đáp án và phúc khảo. */
function AttemptResult({ examId, sessionId, onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [target, setTarget] = useState(null);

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

  const send = async (questionId, reason) => {
    try {
      const response = await requestExamReview(examId, sessionId, { questionId, reason });
      toast.success(response.message);
      await load();
      onChanged?.();
      return true;
    } catch (err) {
      toast.error(featureErrorMessage(err));
      return false;
    }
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
        <PublishedResult data={data} onRequest={setTarget} />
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
            <button
              type="button"
              onClick={() => {
                load();
                onChanged?.();
              }}
              className="gg-btn px-4 py-2 text-sm"
            >
              {t("Kiểm tra lại")}
            </button>
          }
        />
      )}

      <ReviewRequestModal target={target} onClose={() => setTarget(null)} onSubmit={send} />
    </>
  );
}

export default AttemptResult;
