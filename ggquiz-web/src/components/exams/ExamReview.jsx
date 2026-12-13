import { useMemo } from "react";
import { Volume2 } from "lucide-react";
import { answerValue, isBlankAnswer } from "../../domain/examScoringEngine";
import {
  essayToPlainText,
  getFormat,
  groupExamQuestions,
  isOpenFormat,
  sanitizeHtml,
} from "../../utils/examFormats";
import { formatPoints, formatTen } from "../../utils/scoreFormat";
import AnswerOptions from "./AnswerOptions";
import AnswerReference from "./AnswerReference";
import EssayAnnotator from "./EssayAnnotator";
import PartScoreTable from "./PartScoreTable";
import { t } from "../../i18n";

const STATUS = {
  correct: { get label() { return t("Đúng"); }, chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300", dot: "bg-emerald-600 text-white" },
  wrong: { label: "Sai", chip: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300", dot: "bg-rose-600 text-white" },
  graded: { get label() { return t("Đã chấm"); }, chip: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300", dot: "bg-indigo-600 text-white" },
  pending: { get label() { return t("Chờ chấm"); }, chip: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300", dot: "bg-amber-500 text-white" },
  blank: { get label() { return t("Chưa trả lời"); }, chip: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-gg-muted", dot: "bg-slate-200 text-slate-600" },
};

function statusOf(info, given) {
  if (isBlankAnswer(given)) return "blank";
  if (!info) return "graded";
  if (info.pending) return "pending";
  if (info.isManual || info.overridden) return "graded";
  return info.isCorrect ? "correct" : "wrong";
}

function Label({ children }) {
  return <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">{children}</p>;
}

function StudentAnswer({ question, given, inlineComments, answerLabel }) {
  const empty = isBlankAnswer(given);
  if (question.type === "speaking") {
    return (
      <div className="mt-3">
        <Label>{answerLabel}</Label>
        {String(given).startsWith("data:audio") ? (
          <audio controls src={given} className="mt-1.5 w-full">
            {t("Trình duyệt không hỗ trợ audio.")}
          </audio>
        ) : (
          <p className="mt-1.5 text-sm text-slate-500">{t("Không có bản ghi âm.")}</p>
        )}
      </div>
    );
  }
  // Bài viết lưu dạng HTML: hiện chữ thuần để không chạy mã do thí sinh gửi lên
  const text = essayToPlainText(given);
  return (
    <div className="mt-3">
      <Label>{answerLabel}</Label>
      {inlineComments?.length ? (
        <div className="mt-1.5">
          <EssayAnnotator text={text} comments={inlineComments} readOnly />
        </div>
      ) : (
        <p className="mt-1.5 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] text-gray-800 dark:text-gg-text">
          {empty ? t("Chưa trả lời") : text}
        </p>
      )}
    </div>
  );
}

function ScoreLine({ info, legacyItem }) {
  // Bài chấm theo cách cũ: chỉ có điểm giáo viên nhập, không có trọng số phân cấp
  if (!info) {
    return legacyItem?.score != null ? (
      <p className="text-sm font-bold text-indigo-700">
        {t("Điểm giáo viên chấm: {score}", { score: `${formatTen(legacyItem.score)}/${legacyItem.maxScore || 10}` })}
      </p>
    ) : null;
  }
  if (info.pending) {
    return (
      <p className="text-sm font-bold text-amber-600">
        {t("Chờ chấm · Trọng số tối đa: {formatPoints} điểm", { formatPoints: formatPoints(info.maxScore) })}
      </p>
    );
  }
  return (
    <p className="text-sm font-bold text-gray-900">
      {info.isManual || info.overridden ? (
        <span className="mr-1 font-semibold text-slate-500">
          {info.overridden ? t("Chấm lại") : t("Chấm")} {formatTen(info.score10)}/10 →
        </span>
      ) : null}
      {t("{formatPoints} / {formatPoints2} điểm", { formatPoints: formatPoints(info.earned), formatPoints2: formatPoints(info.maxScore) })}
    </p>
  );
}

function ReviewQuestion({ question, number, info, given, note, showScores, answerLabel, action }) {
  const status = STATUS[statusOf(info, given)];
  const format = getFormat(question.type);
  const isManual = info ? info.isManual : !String(question.correctKey || "").trim();
  const hasOptions = Boolean(question.options?.length);

  return (
    <article
      id={`review-question-${question.id}`}
      className="scroll-mt-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-purple-700">
          {t("Câu {number}", { number })}
          <span className="text-xs font-semibold text-slate-400">{format.shortLabel}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${status.chip}`}>{status.label}</span>
        </p>
        <ScoreLine info={showScores ? info : null} legacyItem={showScores ? null : note} />
      </div>

      {isOpenFormat(question.type) ? (
        <div
          className="exam-rich-text mt-3 text-base font-semibold text-gray-900"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(question.prompt) }}
        />
      ) : (
        <p className="mt-3 text-base font-semibold whitespace-pre-wrap text-gray-900">{question.prompt}</p>
      )}
      {question.meta?.starter ? (
        <p className="mt-2 text-sm text-slate-500">
          {t("Gợi ý:")}{" "}<span className="font-semibold text-slate-700">{question.meta.starter}</span>
        </p>
      ) : null}

      {hasOptions ? (
        <AnswerOptions question={question} given={given} />
      ) : (
        <StudentAnswer
          question={question}
          given={given}
          inlineComments={note?.inlineComments}
          answerLabel={answerLabel}
        />
      )}

      <AnswerReference question={question} isManual={isManual} />

      {note?.comment || note?.voiceComment?.dataUrl ? (
        <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <p className="text-xs font-bold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
            {t("Nhận xét")}
          </p>
          {note.comment ? (
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-indigo-950 dark:text-indigo-100">
              {note.comment}
            </p>
          ) : null}
          {note.voiceComment?.dataUrl ? (
            <audio controls src={note.voiceComment.dataUrl} className="mt-2 w-full">
              {t("Trình duyệt không hỗ trợ audio.")}
            </audio>
          ) : null}
        </div>
      ) : null}

      {action ? <div className="mt-3 flex justify-end">{action}</div> : null}
    </article>
  );
}

/**
 * Xem lại một bài đã nộp: bảng điểm theo phần, từng câu với bài làm, đáp án, lời giải và nhận xét.
 * Dùng cho thi thử và trang Kết quả thi.
 *
 * `feedback[questionId]`: { comment, inlineComments, voiceComment, score, maxScore }
 * `showScores = false` cho bài công bố theo cách cũ (không có bảng điểm phân cấp).
 */
function ExamReview({
  questions,
  answers,
  result,
  feedback = {},
  overallComment = "",
  showScores = true,
  answerLabel = t("Bài làm của bạn"),
  renderQuestionAction,
}) {
  const groups = useMemo(() => groupExamQuestions(questions), [questions]);
  const infoOf = (question) => result?.questions?.[String(question.id)] || null;

  return (
    <div className="space-y-5">
      {showScores ? <PartScoreTable result={result} /> : null}

      {overallComment ? (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <p className="text-xs font-bold tracking-wide text-indigo-700 uppercase dark:text-indigo-300">
            {t("Nhận xét chung")}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-indigo-950 dark:text-indigo-100">
            {overallComment}
          </p>
        </div>
      ) : null}

      {questions.length > 3 ? (
        <nav aria-label={t("Chuyển tới câu")} className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
          <ul className="flex flex-wrap gap-1.5">
            {questions.map((question, index) => {
              const status = STATUS[statusOf(infoOf(question), answerValue(answers, question.id))];
              return (
                <li key={question.id}>
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById(`review-question-${question.id}`)
                        ?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                    aria-label={t("Câu {value}: {label}", { value: index + 1, label: status.label })}
                    title={status.label}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold ${status.dot}`}
                  >
                    {index + 1}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      {groups.map((group) => (
        <section key={group.id} className="space-y-4">
          {group.showSectionTitle ? (
            <h2 className="text-lg font-extrabold text-gray-900">{group.sectionTitle}</h2>
          ) : null}
          {group.instruction && group.instruction !== group.passage ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-500">{group.instruction}</p>
          ) : null}
          {group.audioUrl ? (
            <div className="rounded-xl border border-gray-200 bg-white p-3">
              <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                <Volume2 className="h-3.5 w-3.5" />
                {t("Bài nghe")}
              </p>
              <audio controls src={group.audioUrl} className="w-full">
                {t("Trình duyệt không hỗ trợ audio.")}
              </audio>
            </div>
          ) : null}
          {group.passage ? (
            <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-gray-200 bg-slate-50 p-4 text-sm leading-relaxed whitespace-pre-wrap text-gray-700">
              {group.passage}
            </div>
          ) : null}
          {group.items.map(({ question, index }) => (
            <ReviewQuestion
              key={question.id}
              question={question}
              number={index + 1}
              info={infoOf(question)}
              given={answerValue(answers, question.id)}
              note={feedback?.[question.id] || feedback?.[String(question.id)]}
              showScores={showScores}
              answerLabel={answerLabel}
              action={renderQuestionAction?.(question, index + 1)}
            />
          ))}
        </section>
      ))}
    </div>
  );
}

export default ExamReview;
