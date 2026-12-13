import { t } from "../../i18n";

/** Đáp án đúng / đáp án tham khảo và lời giải của một câu. */
function AnswerReference({ question, isManual }) {
  const explanation = String(question.explanation || "").trim();
  const expected = String(question.meta?.expectedAnswer || (isManual ? question.correctKey : "") || "").trim();
  const wordKey = !isManual && !question.options?.length ? String(question.correctKey || "").trim() : "";
  if (!explanation && !expected && !wordKey) return null;
  return (
    <div className="mt-3 space-y-2">
      {wordKey || expected ? (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 dark:border-green-500/30 dark:bg-green-500/10">
          <p className="text-xs font-bold tracking-wide text-green-700 uppercase dark:text-green-300">
            {wordKey ? t("Đáp án đúng") : t("Đáp án tham khảo")}
          </p>
          <p className="mt-1 text-sm font-bold whitespace-pre-wrap text-green-800 dark:text-green-200">
            {wordKey || expected}
          </p>
        </div>
      ) : null}
      {explanation ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
          <p className="text-xs font-bold tracking-wide text-amber-700 uppercase dark:text-amber-300">
            {t("Lời giải chi tiết")}
          </p>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-amber-950/80 dark:text-amber-100">
            {explanation}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default AnswerReference;
