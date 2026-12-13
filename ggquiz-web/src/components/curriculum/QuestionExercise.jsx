import { Check } from "lucide-react";
import { splitBlanks } from "../../domain/textbook";
import { t } from "../../i18n";

const LETTERS = "ABCDEFGH";
const ANSWER_CLASS = "font-bold text-emerald-600 dark:text-emerald-400";

function Correct({ children }) {
  return (
    <span className={ANSWER_CLASS}>
      {children}
      <Check className="ml-1 inline h-4 w-4 align-[-2px]" aria-label={t("Đáp án đúng")} />
    </span>
  );
}

/** Đề điền khuyết: ô trống chỉ được điền khi đã mở đáp án. */
function FillBlank({ item, shown }) {
  const pieces = splitBlanks(item.question, item.answer);
  const hasBlank = pieces.some((piece) => piece.blank !== undefined);
  return (
    <>
      <p className="leading-loose whitespace-pre-wrap [overflow-wrap:anywhere]">
        {pieces.map((piece, index) => {
          if (piece.blank === undefined) return <span key={index}>{piece.text}</span>;
          return shown ? (
            <span key={index} className="mx-1 inline-block border-b-2 border-emerald-500 px-1">
              <Correct>{piece.blank}</Correct>
            </span>
          ) : (
            <span key={index} className="mx-1 inline-block w-24 border-b-2 border-dotted border-gg-muted">
              <span className="sr-only">{t("chỗ trống")}</span>&nbsp;
            </span>
          );
        })}
      </p>
      {shown && !hasBlank ? (
        <p className="mt-1">
          <Correct>{item.answer}</Correct>
        </p>
      ) : null}
    </>
  );
}

function MultipleChoice({ item, shown }) {
  return (
    <>
      <p className="leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{item.question}</p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {item.options.map((option, index) => {
          const correct = shown && LETTERS[index] === item.answer;
          return (
            <li
              key={index}
              className={`border px-3 py-2 text-sm [overflow-wrap:anywhere] ${
                correct ? "border-emerald-500 bg-emerald-500/10" : "border-gg-border"
              }`}
            >
              <span className="mr-2 font-bold">{LETTERS[index]}.</span>
              {correct ? <Correct>{option}</Correct> : option}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Rewrite({ item, shown }) {
  return (
    <>
      <p className="leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{item.question}</p>
      {item.hint ? <p className="mt-1 text-sm text-gg-muted">{t("Gợi ý: {hint}", { hint: item.hint })}</p> : null}
      {shown ? (
        <p className="mt-2 border-l-4 border-emerald-500 pl-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Correct>{item.answer}</Correct>
        </p>
      ) : null}
    </>
  );
}

const RENDERERS = { FILL_BLANK: FillBlank, MULTIPLE_CHOICE: MultipleChoice, REWRITE_ESSAY: Rewrite };

/** Các câu của một bài tập; mỗi câu có nút "?" mở hoặc ẩn đáp án và lời giải thích. */
function QuestionExercise({ exercise, isShown, onToggle }) {
  const Body = RENDERERS[exercise.exerciseType];
  if (!Body) return null;

  return (
    <ol className="space-y-3">
      {exercise.items.map((item, index) => {
        const shown = isShown(index);
        return (
          <li key={index} className="flex gap-3 border border-gg-border p-3">
            <span className="w-6 shrink-0 text-right font-bold text-gg-muted">{index + 1}.</span>
            <div className="min-w-0 flex-1">
              <Body item={item} shown={shown} />
              {shown && item.explanation ? (
                <p className="mt-2 border border-gg-accent/30 bg-gg-accent/10 px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
                  <span className="font-bold">{t("Giải thích:")}{" "}</span>
                  {item.explanation}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onToggle(index)}
              aria-pressed={shown}
              aria-label={t("{value} đáp án câu {value2}", { value: shown ? t("Ẩn") : t("Xem"), value2: index + 1 })}
              title={shown ? t("Ẩn đáp án") : t("Xem đáp án")}
              className={`flex h-8 w-8 shrink-0 items-center justify-center border text-base font-black transition ${
                shown
                  ? "border-gg-accent bg-gg-accent text-gg-on-accent"
                  : "border-gg-border text-gg-accent hover:border-gg-accent"
              }`}
            >
              ?
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default QuestionExercise;
