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
        <div className="gg-tone gg-tone--ok rounded-xl px-4 py-3">
          <p className="gg-tone__label text-xs font-bold tracking-wide uppercase">
            {wordKey ? t("Đáp án đúng") : t("Đáp án tham khảo")}
          </p>
          <p className="gg-tone__body mt-1 text-sm font-bold whitespace-pre-wrap">
            {wordKey || expected}
          </p>
        </div>
      ) : null}
      {explanation ? (
        <div className="gg-tone gg-tone--warn rounded-xl px-4 py-3">
          <p className="gg-tone__label text-xs font-bold tracking-wide uppercase">
            {t("Lời giải chi tiết")}
          </p>
          <p className="gg-tone__body mt-1 text-sm leading-relaxed whitespace-pre-wrap">
            {explanation}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default AnswerReference;
