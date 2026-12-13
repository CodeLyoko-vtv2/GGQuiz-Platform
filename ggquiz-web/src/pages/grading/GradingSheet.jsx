import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, ChevronLeft, ChevronRight, Save, Sparkles } from "lucide-react";
import { getParticipantSheet, saveParticipantGrade, suggestGrades } from "../../api/gradingApi";
import { featureErrorMessage } from "../../api/featureError";
import {
  applySuggestions,
  countApplicableSuggestions,
  gradeItemOf,
  previewScore,
  weightsByQuestion,
  withGradeItem,
} from "../../domain/gradingSheet";
import { isBlankAnswer } from "../../domain/examScoringEngine";
import ConfirmModal from "../../components/common/ConfirmModal";
import PartScoreTable from "../../components/exams/PartScoreTable";
import GradingBadge from "../../components/grading/GradingBadge";
import UserIdentityBadge from "../../components/profile/UserIdentityBadge";
import QuestionPaper from "../../components/grading/QuestionPaper";
import ScorePanel, { ReviewRequestNote } from "../../components/grading/ScorePanel";
import { formatDateTime } from "../../utils/dateFormat";
import { formatPoints } from "../../utils/scoreFormat";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

function chipTone(info, hasRequest, active) {
  const ring = hasRequest ? "ring-2 ring-rose-500 " : "";
  if (active) return `${ring}bg-indigo-600 text-white`;
  if (info.pending) return `${ring}bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200`;
  if (!info.answered) return `${ring}bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-gg-muted`;
  if (info.isManual || info.overridden) {
    return `${ring}bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200`;
  }
  return info.isCorrect
    ? `${ring}bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200`
    : `${ring}bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200`;
}

// Câu nên mở trước: câu đang được phúc khảo, rồi câu tự luận chưa chấm
function firstQuestionId(sheet) {
  const asked = sheet.reviewRequests.find((item) => item.status === "pending" && item.questionId);
  if (asked) return asked.questionId;
  const items = sheet.grading.items || {};
  const ungraded = sheet.questions.find(
    (question) =>
      !question.options?.length &&
      !isBlankAnswer(question.studentAnswer) &&
      (items[String(question.id)]?.score ?? null) === null
  );
  return (ungraded || sheet.questions[0])?.id ?? null;
}

function Sheet({ examId, sessionId, participantId }) {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const [grading, setGrading] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [suggested, setSuggested] = useState(null);
  const [response, setResponse] = useState("");
  const [leaveTo, setLeaveTo] = useState("");

  useEffect(() => {
    let cancelled = false;
    getParticipantSheet(examId, sessionId, participantId)
      .then((data) => {
        if (cancelled) return;
        setSheet(data);
        setGrading(data.grading);
        setCurrentId(firstQuestionId(data));
      })
      .catch((err) => {
        if (!cancelled) setError(featureErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [examId, sessionId, participantId]);

  // Đóng tab hoặc tải lại trang khi còn thay đổi chưa lưu thì trình duyệt hỏi lại
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const questions = useMemo(() => sheet?.questions || [], [sheet]);
  const quit = sheet?.participant.status === "quit";
  const answers = useMemo(
    () => Object.fromEntries(questions.map((question) => [question.id, question.studentAnswer])),
    [questions]
  );
  const weights = useMemo(() => weightsByQuestion(questions), [questions]);
  const result = useMemo(
    () => previewScore(questions, answers, grading, { quit }),
    [questions, answers, grading, quit]
  );

  const go = (to) => {
    if (dirty) setLeaveTo(to);
    else navigate(to);
  };

  const backTo = `/exams/${examId}/grading/${sessionId}`;

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gg-bg px-6 text-center text-gg-text">
        <p className="max-w-md text-sm font-semibold text-rose-600">{error}</p>
        <Link to={backTo} className="gg-btn px-4 py-2 text-sm">
          {t("Về danh sách thí sinh")}
        </Link>
      </div>
    );
  }

  if (!sheet || !grading || !questions.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gg-bg text-sm text-gg-muted">
        {sheet && !questions.length ? (
          t("Bí kíp này không còn câu hỏi nào.")
        ) : (
          <ThematicLoader size="page" label={t("Đang mở bài làm...")} />
        )}
      </div>
    );
  }

  const { participant, session, participantIds, reviewRequests } = sheet;
  const published = participant.published;
  const readOnly = participant.locked || busy === "save";
  const appeal = published && !participant.locked;
  const pendingRequests = reviewRequests.filter((item) => item.status === "pending");
  const wholeRequests = pendingRequests.filter((item) => !item.questionId);
  const resolvedRequests = reviewRequests.filter((item) => item.status !== "pending");

  const current = questions.find((item) => item.id === currentId) || questions[0];
  const number = questions.indexOf(current) + 1;
  const info = result.questions[String(current.id)];
  const item = gradeItemOf(grading, current.id);
  const position = participantIds.indexOf(Number(participantId));
  const previousId = position > 0 ? participantIds[position - 1] : null;
  const nextId = position >= 0 ? participantIds[position + 1] : null;
  const suggestions = suggested?.suggestions || {};
  const applicable = readOnly ? 0 : countApplicableSuggestions(grading, suggestions);
  const canSuggest =
    !participant.locked && !quit && Object.values(result.questions).some((q) => q.isManual && q.answered);
  // Bài công bố theo cách cũ giữ nguyên điểm chính thức, không quy về thang 10
  const legacyLocked = participant.legacy && participant.locked;

  const change = (updater) => {
    setGrading(updater);
    setDirty(true);
  };

  const save = async () => {
    if (busy) return;
    setBusy("save");
    try {
      const data = await saveParticipantGrade(examId, sessionId, participantId, {
        grading,
        ...(appeal ? { response } : {}),
      });
      setSheet(data);
      setGrading(data.grading);
      setDirty(false);
      setResponse("");
      toast.success(data.message);
    } catch (err) {
      toast.error(featureErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const suggest = async () => {
    if (busy) return;
    setBusy("suggest");
    try {
      setSuggested(await suggestGrades(examId, sessionId, participantId));
      toast.success(t("Thần thú hộ mệnh đã gợi ý điểm. Hãy xem lại trước khi lưu."));
    } catch (err) {
      toast.error(featureErrorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gg-bg text-gg-text lg:h-screen">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-gg-border bg-gg-panel px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => go(backTo)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-gg-muted hover:text-gg-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Danh sách thí sinh")}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <UserIdentityBadge user={participant} size="md" as="h1" />
            {pendingRequests.length ? <GradingBadge tone="danger" label={t("Cần phúc khảo")} /> : null}
            {published ? <GradingBadge tone="success" label={t("Đã công bố")} /> : null}
            {quit ? <GradingBadge tone="danger" label={t("Bỏ cuộc")} /> : null}
          </div>
          <p className="truncate text-xs text-gg-muted">
            {t("{title} · Mã phòng {code} · Nộp lúc {formatDateTime}", { title: session.exam.title, code: session.code, formatDateTime: formatDateTime(participant.submittedAt) })}
            {participant.violationCount ? t(" · {violationCount} cảnh báo gian lận", { violationCount: participant.violationCount }) : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 text-right">
            <p className="text-lg leading-tight font-black tabular-nums">
              {legacyLocked
                ? `${participant.score}/${participant.maxScore}`
                : `${formatPoints(result.total)}/10`}
            </p>
            <p className="text-xs text-gg-muted">
              {result.pendingCount && !legacyLocked
                ? t("Còn {pendingCount} câu chưa chấm", { pendingCount: result.pendingCount })
                : t("Điểm tổng")}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => go(`${backTo}/${previousId}`)}
              disabled={!previousId}
              aria-label={t("Bài trước")}
              title={t("Bài trước")}
              className="gg-btn px-2 py-2 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-gg-muted tabular-nums">
              {position + 1}/{participantIds.length}
            </span>
            <button
              type="button"
              onClick={() => go(`${backTo}/${nextId}`)}
              disabled={!nextId}
              aria-label={t("Bài kế tiếp")}
              title={t("Bài kế tiếp")}
              className="gg-btn px-2 py-2 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {canSuggest ? (
            <button
              type="button"
              onClick={suggest}
              disabled={Boolean(busy)}
              className="gg-btn px-3 py-2 text-sm disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {busy === "suggest" ? t("Đang chấm thử...") : t("Thần thú hộ mệnh gợi ý điểm")}
            </button>
          ) : null}
          {participant.locked ? null : (
            <button
              type="button"
              onClick={save}
              // Phúc khảo có thể giữ nguyên điểm và chỉ phản hồi, nên không bắt phải sửa gì
              disabled={Boolean(busy) || (!dirty && !appeal)}
              className="gg-btn-primary px-4 py-2 text-sm disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              {busy === "save" ? t("Đang lưu...") : appeal ? t("Cập nhật điểm phúc khảo") : t("Lưu điểm")}
            </button>
          )}
        </div>
      </header>

      {participant.locked ? (
        <p className="shrink-0 border-b border-gg-border bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 sm:px-6 dark:bg-emerald-500/10 dark:text-emerald-200">
          {t("Kết quả đã công bố và được khóa. Chỉ chấm lại được khi thí sinh gửi yêu cầu phúc khảo.")}
        </p>
      ) : null}
      {legacyLocked || (participant.legacy && appeal) ? (
        <p className="shrink-0 border-b border-gg-border bg-amber-50 px-4 py-2 text-sm text-amber-800 sm:px-6 dark:bg-amber-500/10 dark:text-amber-200">
          {t("Bài này được công bố theo cách tính cũ ({score}/{maxScore}).", { score: participant.score, maxScore: participant.maxScore })}
          {appeal ? t(" Khi lưu, điểm sẽ được tính lại theo thang 10.") : ""}
        </p>
      ) : null}
      {wholeRequests.length ? (
        <div className="shrink-0 space-y-2 px-4 pt-3 sm:px-6">
          {wholeRequests.map((request) => (
            <ReviewRequestNote key={request.id} request={request} target={t("toàn bài")} />
          ))}
        </div>
      ) : null}

      <nav aria-label={t("Chọn câu")} className="flex shrink-0 gap-1.5 overflow-x-auto px-4 pt-3 pb-1 sm:px-6">
        {questions.map((question, index) => {
          const asked = pendingRequests.some((row) => row.questionId === question.id);
          return (
            <button
              key={question.id}
              type="button"
              onClick={() => setCurrentId(question.id)}
              aria-current={question.id === current.id ? "true" : undefined}
              title={asked ? t("Thí sinh đề nghị phúc khảo câu này") : undefined}
              className={`h-9 min-w-9 shrink-0 rounded px-2 text-sm font-bold ${chipTone(
                result.questions[String(question.id)],
                asked,
                question.id === current.id
              )}`}
            >
              {index + 1}
            </button>
          );
        })}
      </nav>

      <div className="grid flex-1 gap-4 p-4 sm:px-6 lg:min-h-0 lg:grid-cols-[1.15fr_1fr]">
        <section className="border border-gg-border bg-gg-panel p-5 lg:min-h-0 lg:overflow-y-auto">
          <QuestionPaper
            question={current}
            number={number}
            weight={weights[String(current.id)]}
            isManual={info.isManual}
            comments={item.inlineComments}
            readOnly={readOnly}
            onComments={(inlineComments) =>
              change((prev) => withGradeItem(prev, current.id, { inlineComments }))
            }
          />
        </section>

        <section className="space-y-5 border border-gg-border bg-gg-panel p-5 lg:min-h-0 lg:overflow-y-auto">
          {applicable ? (
            <button
              type="button"
              onClick={() => change((prev) => applySuggestions(prev, suggestions))}
              className="gg-btn w-full px-3 py-2 text-sm"
            >
              <Sparkles className="h-4 w-4" />
              {t("Điền điểm gợi ý cho {applicable} câu chưa chấm", { applicable })}
            </button>
          ) : null}
          <ScorePanel
            question={current}
            number={number}
            weight={weights[String(current.id)]}
            info={info}
            item={item}
            requests={pendingRequests.filter((row) => row.questionId === current.id)}
            suggestion={suggestions[String(current.id)]}
            readOnly={readOnly}
            quit={quit}
            appeal={appeal}
            onChange={(patch) => change((prev) => withGradeItem(prev, current.id, patch))}
            onApplySuggestion={() =>
              change((prev) => applySuggestions(prev, suggestions, current.id))
            }
          />

          <div className="border-t border-gg-border pt-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">{t("Nhận xét chung cho cả bài")}</span>
              <textarea
                value={grading.overallComment || ""}
                onChange={(event) => {
                  const overallComment = event.target.value;
                  change((prev) => ({ ...prev, overallComment }));
                }}
                disabled={readOnly}
                maxLength={4000}
                rows={3}
                placeholder={t("Lời nhận xét gửi thí sinh khi công bố điểm...")}
                className="w-full resize-y border border-gg-border px-3 py-2 text-sm outline-none focus:border-indigo-500 disabled:opacity-60"
              />
            </label>
            {suggested?.overall && !readOnly ? (
              <button
                type="button"
                onClick={() => change((prev) => ({ ...prev, overallComment: suggested.overall }))}
                title={suggested.overall}
                className="gg-btn mt-2 px-3 py-1.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t("Dùng nhận xét chung của Thần thú hộ mệnh")}
              </button>
            ) : null}
          </div>

          {appeal ? (
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">{t("Phản hồi phúc khảo gửi thí sinh")}</span>
              <textarea
                value={response}
                onChange={(event) => setResponse(event.target.value)}
                maxLength={2000}
                rows={3}
                placeholder={t("Giải thích vì sao giữ nguyên hoặc thay đổi điểm...")}
                className="w-full resize-y border border-gg-border px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </label>
          ) : null}

          {resolvedRequests.length ? (
            <div className="space-y-1 text-xs text-gg-muted">
              <p className="font-bold uppercase">{t("Phúc khảo đã xử lý")}</p>
              {resolvedRequests.map((request) => (
                <p key={request.id}>
                  {formatDateTime(request.resolvedAt)}: {request.previousScore} → {request.newScore}/10
                </p>
              ))}
            </div>
          ) : null}

          {legacyLocked ? null : <PartScoreTable result={result} />}
        </section>
      </div>

      <ConfirmModal
        open={Boolean(leaveTo)}
        title={t("Bỏ thay đổi chưa lưu?")}
        message={t("Bạn đã sửa điểm hoặc nhận xét nhưng chưa bấm lưu.")}
        confirmLabel={t("Rời đi")}
        onCancel={() => setLeaveTo("")}
        onConfirm={() => navigate(leaveTo)}
      />
    </div>
  );
}

/** Chấm một bài thi: đổi thí sinh thì làm mới toàn bộ trạng thái của phiếu. */
function GradingSheet() {
  const { id, sessionId, participantId } = useParams();
  return (
    <Sheet
      key={`${sessionId}-${participantId}`}
      examId={id}
      sessionId={sessionId}
      participantId={participantId}
    />
  );
}

export default GradingSheet;
