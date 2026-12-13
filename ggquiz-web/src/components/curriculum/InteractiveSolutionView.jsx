import { useEffect, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Eye, EyeOff, Languages } from "lucide-react";
import useSpeechPlayer from "../../hooks/useSpeechPlayer";
import { speechLangFor, unitLabel } from "../../domain/textbook";
import DialogueExercise from "./DialogueExercise";
import QuestionExercise from "./QuestionExercise";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const isDialogue = (exercise) => exercise.exerciseType === "DIALOGUE_READING";

const answerKeys = (exercises) =>
  exercises
    .filter((exercise) => !isDialogue(exercise))
    .flatMap((exercise) => exercise.items.map((_, index) => `${exercise.id}:${index}`));

/** Bài tập của một tiểu mục, đánh số 1, 2, 3...; thanh công cụ ở dưới. */
function LessonBody({ lesson, content, error, onRetry, translate, onToggleTranslate, player, previous, next, onOpenLesson }) {
  const [revealed, setRevealed] = useState(() => new Set());
  const exercises = content?.exercises || [];
  const keys = answerKeys(exercises);
  const allShown = keys.length > 0 && keys.every((key) => revealed.has(key));
  const hasTranslation = exercises.some(
    (exercise) => isDialogue(exercise) && exercise.items.some((item) => item.translation)
  );

  const toggle = (key) =>
    setRevealed((current) => {
      const updated = new Set(current);
      if (updated.has(key)) updated.delete(key);
      else updated.add(key);
      return updated;
    });

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <article className="mx-auto max-w-3xl px-4 py-6">
          <p className="text-xs font-bold tracking-[0.14em] text-gg-muted uppercase">{unitLabel(lesson.unit)}</p>
          {lesson.sectionTag ? (
            <p className="mt-2 font-display text-sm font-bold tracking-[0.14em] text-gg-accent uppercase">
              {lesson.sectionTag}
            </p>
          ) : null}
          <h1 className="mt-1 text-2xl font-extrabold [overflow-wrap:anywhere]">{lesson.title}</h1>

          {error ? (
            <div className="mt-6 text-sm">
              <p role="alert" className="font-semibold text-rose-600">
                {error}
              </p>
              <button type="button" onClick={onRetry} className="gg-btn mt-3 px-3 py-1.5 text-sm">
                {t("Thử lại")}
              </button>
            </div>
          ) : null}
          {!content && !error ? <ThematicLoader label={t("Đang tải lời giải...")} /> : null}
          {content && !exercises.length ? (
            <p className="mt-6 gg-empty px-4 py-8 text-center text-sm text-gg-muted">
              {t("Mục này chưa có lời giải.")}
            </p>
          ) : null}

          <div className="mt-5 space-y-6">
            {exercises.map((exercise, position) => (
              <section key={exercise.id} className="border border-gg-border bg-gg-panel p-4 sm:p-5">
                <header className="mb-3 flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-gg-accent font-display text-base font-bold text-gg-on-accent">
                    {position + 1}
                  </span>
                  <h2 className="min-w-0 pt-1 font-bold whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {exercise.instruction || (isDialogue(exercise) ? t("Nghe và đọc.") : t("Bài tập"))}
                  </h2>
                </header>
                {isDialogue(exercise) ? (
                  <DialogueExercise exercise={exercise} translate={translate} player={player} />
                ) : (
                  <QuestionExercise
                    exercise={exercise}
                    isShown={(index) => revealed.has(`${exercise.id}:${index}`)}
                    onToggle={(index) => toggle(`${exercise.id}:${index}`)}
                  />
                )}
              </section>
            ))}
          </div>
        </article>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-gg-border bg-gg-panel px-3 py-2">
        <button
          type="button"
          onClick={() => onOpenLesson(previous)}
          disabled={!previous}
          className="gg-btn shrink-0 px-3 py-2 text-sm disabled:opacity-40"
          aria-label={t("Mục trước")}
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">{t("Mục trước")}</span>
        </button>
        <div className="flex min-w-0 flex-wrap justify-center gap-2">
          {hasTranslation ? (
            <button
              type="button"
              onClick={onToggleTranslate}
              aria-pressed={translate}
              className={`gg-btn px-3 py-2 text-sm ${translate ? "border-gg-accent! bg-gg-accent/15!" : ""}`}
            >
              <Languages className="h-4 w-4" />
              {t("Dịch tiếng Việt")}
            </button>
          ) : null}
          {keys.length ? (
            <button
              type="button"
              onClick={() => setRevealed(allShown ? new Set() : new Set(keys))}
              className="gg-btn-primary px-3 py-2 text-sm"
            >
              {allShown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {allShown ? t("Ẩn đáp án") : t("Hiện tất cả đáp án")}
            </button>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => onOpenLesson(next)}
          disabled={!next}
          className="gg-btn shrink-0 px-3 py-2 text-sm disabled:opacity-40"
          aria-label={t("Mục sau")}
        >
          <span className="hidden sm:inline">{t("Mục sau")}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </>
  );
}

/**
 * Chế độ "Xem lời giải chi tiết". `lessons` là danh sách tiểu mục theo thứ tự mục lục để
 * chuyển mục trước / sau.
 */
function InteractiveSolutionView({ subject, lesson, lessons, content, error, onRetry, onOpenLesson }) {
  const [translate, setTranslate] = useState(false);
  const player = useSpeechPlayer(speechLangFor(subject));
  const { stop } = player;

  // Chuyển mục hoặc rời chế độ lời giải thì ngừng đọc
  useEffect(() => stop, [lesson?.id, stop]);

  if (!lesson) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-gg-muted">
        <BookOpen className="h-8 w-8" />
        <p className="text-sm">{t("Sách này chưa có mục nào để xem lời giải.")}</p>
      </div>
    );
  }

  const position = lessons.findIndex((item) => item.id === lesson.id);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Đổi mục thì đóng lại mọi đáp án đã mở */}
      <LessonBody
        key={lesson.id}
        lesson={lesson}
        content={content}
        error={error}
        onRetry={onRetry}
        translate={translate}
        onToggleTranslate={() => setTranslate((value) => !value)}
        player={player}
        previous={position > 0 ? lessons[position - 1] : null}
        next={position >= 0 ? lessons[position + 1] || null : null}
        onOpenLesson={onOpenLesson}
      />
    </div>
  );
}

export default InteractiveSolutionView;
