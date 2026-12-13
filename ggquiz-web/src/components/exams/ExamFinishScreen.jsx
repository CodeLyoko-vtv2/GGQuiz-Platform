import { ArrowLeft, CheckCircle2, ClipboardCheck, Hourglass } from "lucide-react";
import { formatPoints } from "../../utils/scoreFormat";
import { t } from "../../i18n";

function ScoreRing({ score, maxScore }) {
  const percent = maxScore > 0 ? Math.max(0, Math.min(100, (score / maxScore) * 100)) : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative mx-auto h-36 w-36">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--gg-border)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={percent >= 70 ? "#16a34a" : percent >= 40 ? "#f59e0b" : "#ef4444"}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (percent / 100) * circumference}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-3xl font-black tabular-nums text-slate-900">{formatPoints(score)}</p>
        <p className="text-[11px] font-semibold text-slate-400">{t("trên {maxScore} điểm", { maxScore })}</p>
      </div>
    </div>
  );
}

/**
 * Màn hình sau khi nộp bài.
 *   mode "score": có điểm ngay; mode "pending": chờ giáo viên chấm và công bố
 *   correct / wrong: số câu chấm máy; parts: điểm từng phần; notice: trạng thái chấm tự luận
 */
function ExamFinishScreen({
  mode = "score",
  quit = false,
  title,
  score = 0,
  maxScore = 10,
  correct = 0,
  wrong = 0,
  parts = [],
  submittedAt,
  durationLabel,
  lengthLabel,
  notice = null,
  reviewLabel = t("Xem lại bài đã nộp và đáp án"),
  onReview,
  backLabel = t("Quay về chi tiết bí kíp"),
  onBack,
}) {
  const pending = mode === "pending";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg sm:p-10">
        {pending ? (
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 ring-8 ring-amber-50/70">
            <Hourglass className="h-10 w-10 text-amber-500" />
          </div>
        ) : (
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/70">
            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          </div>
        )}

        <h1 className={`mt-5 text-2xl font-black sm:text-3xl ${quit ? "text-slate-800" : "text-emerald-600"}`}>
          {quit ? t("Đã thoát bài thi") : t("Nộp bài thành công!")}
        </h1>
        {title ? <p className="mt-1 text-sm font-medium text-slate-500">{title}</p> : null}

        {quit ? (
          <p className="mt-4 text-sm leading-relaxed text-slate-600">{t("Bạn đã thoát bài thi nên nhận 0 điểm.")}</p>
        ) : pending ? (
          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            {t("Bài làm của bạn đã được ghi nhận và đang chờ giáo viên chấm điểm. Bạn sẽ nhận thông báo khi kết quả được công bố.")}
          </p>
        ) : null}

        {!pending && !quit ? (
          <>
            <div className="mt-6">
              <ScoreRing score={score} maxScore={maxScore} />
            </div>
            {correct + wrong > 0 ? (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-emerald-50 px-4 py-4">
                  <p className="text-[11px] font-bold tracking-wide text-emerald-600 uppercase">{t("Đúng")}</p>
                  <p className="mt-1 text-2xl font-black text-emerald-700">{correct}</p>
                </div>
                <div className="rounded-2xl bg-rose-50 px-4 py-4">
                  <p className="text-[11px] font-bold tracking-wide text-rose-600 uppercase">Sai</p>
                  <p className="mt-1 text-2xl font-black text-rose-700">{wrong}</p>
                </div>
              </div>
            ) : null}
            {parts.length > 1 ? (
              <ul className="mt-4 space-y-1.5 text-left text-sm">
                {parts.map((part) => (
                  <li key={part.key} className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-slate-500">{part.title}</span>
                    <span className="shrink-0 font-bold tabular-nums text-slate-800">
                      {formatPoints(part.score)}/{part.maxScore}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}

        {notice}

        {pending && !quit ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left">
            <p className="mb-3 text-xs font-bold tracking-wide text-slate-500 uppercase">{t("Tóm tắt bài làm")}</p>
            <dl className="space-y-2.5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500">{t("Thời gian nộp bài")}</dt>
                <dd className="font-semibold text-slate-800">{submittedAt || "—"}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500">{t("Tổng thời gian làm bài")}</dt>
                <dd className="font-semibold text-slate-800">{durationLabel || "—"}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-slate-500">{t("Chiều dài bài làm")}</dt>
                <dd className="font-semibold text-slate-800">{lengthLabel || "—"}</dd>
              </div>
            </dl>
          </div>
        ) : null}

        <div className="mt-7 flex flex-col gap-3">
          <button
            type="button"
            onClick={onReview}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <ClipboardCheck className="h-4 w-4" />
            {reviewLabel}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ExamFinishScreen;
