import { Check, X } from "lucide-react";
import { t } from "../../i18n";

/** Các lựa chọn của một câu trắc nghiệm đã nộp: tô đáp án đúng và lựa chọn của người làm bài. */
function AnswerOptions({ question, given, chosenLabel = t("Bạn chọn") }) {
  const key = String(question.correctKey || "").trim().toUpperCase();
  const chosen = String(given || "").trim().toUpperCase();
  return (
    <ul className="mt-3 space-y-2">
      {question.options.map((option) => {
        const optionKey = String(option.key).toUpperCase();
        const isKey = Boolean(key) && optionKey === key;
        const isChosen = optionKey === chosen;
        // Chữ đáp án luôn là màu chữ chính; chỉ nhãn "Bạn chọn" và biểu tượng mang màu đúng / sai
        const tone = isKey
          ? "gg-tone gg-tone--ok font-semibold"
          : isChosen
            ? "gg-tone gg-tone--danger"
            : "border-transparent bg-gray-50 text-gray-700 dark:text-gg-text";
        return (
          <li key={option.key} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm ${tone}`}>
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="mr-2 font-bold">{option.key}.</span>
              {option.text}
            </span>
            <span className={`flex shrink-0 items-center gap-2 text-xs font-bold ${isKey || isChosen ? "gg-tone__strong" : ""}`}>
              {isChosen ? chosenLabel : null}
              {isKey ? <Check className="h-4 w-4" aria-label={t("Đáp án đúng")} /> : null}
              {isChosen && key && !isKey ? <X className="h-4 w-4" aria-label={t("Sai")} /> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default AnswerOptions;
