import { CheckCircle2, Sparkles } from "lucide-react";
import { isOpenFormat } from "../../utils/examFormats";
import {
  answerText,
  buildSampleAnswerPrompt,
  needsRubric,
  rubricFor,
} from "../../utils/examAnswers";
import { t } from "../../i18n";

/** Phần đáp án của một câu trong tab "Xem đáp án", tách rõ khỏi đề bài. */
function AnswerPanel({ question, number, exam, instruction }) {
  const open = isOpenFormat(question.type);
  const answer = answerText(question);
  const explanation = String(question.explanation || "").trim();
  const isChoice = Boolean(question.options?.length);

  return (
    <div className="mt-4 space-y-3 border-t-2 border-dashed border-slate-200 pt-4 dark:border-gg-border">
      {answer ? (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 dark:border-green-500/30 dark:bg-green-500/10">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-green-700 uppercase dark:text-green-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isChoice || question.type === "word_form" ? t("Đáp án đúng") : t("Đáp án mẫu")}
          </p>
          <p className="mt-1.5 text-sm font-bold whitespace-pre-wrap text-green-800 dark:text-green-200">
            {answer}
          </p>
        </div>
      ) : null}

      {explanation ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
          <p className="text-xs font-bold tracking-wide text-amber-700 uppercase dark:text-amber-300">
            {open ? t("Bài mẫu / lời giải của tác giả") : t("Lời giải chi tiết")}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-amber-950/80 dark:text-amber-100">
            {explanation}
          </p>
        </div>
      ) : null}

      {needsRubric(question) ? (
        <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 dark:border-gg-border dark:bg-white/5">
          <p className="inline-block rounded-md border border-purple-200 bg-white px-2.5 py-1 text-xs font-bold text-purple-800 dark:border-gg-border dark:text-white">
            {open
              ? t("Câu hỏi thực hành / tự luận — Không có đáp án cố định")
              : t("Chưa có đáp án mẫu từ tác giả")}
          </p>
          <p className="mt-3 text-xs font-bold tracking-wide text-slate-500 uppercase">
            {t("Tiêu chí chấm điểm & hướng dẫn trả lời")}
          </p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {rubricFor(question.type).map(([name, detail]) => (
              <li
                key={name}
                className="rounded-xl border border-purple-100 bg-white px-3 py-2.5 dark:border-gg-border"
              >
                <p className="text-sm font-bold text-slate-800">{name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{detail}</p>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("ggquiz:open-ai", {
                  detail: {
                    prompt: buildSampleAnswerPrompt({ question, number, exam, instruction }),
                  },
                })
              )
            }
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-700"
          >
            <Sparkles className="h-4 w-4" />
            {t("Tạo đáp án mẫu với Thần thú hộ mệnh")}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default AnswerPanel;
