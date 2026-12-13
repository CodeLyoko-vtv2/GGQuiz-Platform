import { useEffect, useRef } from "react";
import { PanelLeftClose } from "lucide-react";
import { isReviewUnit, unitLabel } from "../../domain/textbook";
import { t } from "../../i18n";

/** Cột "Content" của trình đọc: mọi Unit và tiểu mục; màn hình hẹp thì phủ lên trang sách. */
function BookTocPanel({ units, activeUnitId, activeLessonId, onSelectUnit, onSelectLesson, onClose }) {
  const activeRef = useRef(null);

  // Mục đang xem luôn nằm trong tầm nhìn khi lật trang
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeLessonId, activeUnitId]);

  return (
    <nav
      aria-label={t("Mục lục sách")}
      className="absolute inset-y-0 left-0 z-20 flex w-72 max-w-[85vw] shrink-0 flex-col border-r border-gg-border bg-gg-panel lg:static"
    >
      <div className="flex items-center justify-between border-b border-gg-border px-3 py-2">
        <p className="font-display text-sm font-bold tracking-[0.14em] uppercase">Content</p>
        <button type="button" onClick={onClose} className="gg-btn p-1.5" aria-label={t("Thu gọn mục lục")} title={t("Thu gọn mục lục")}>
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>
      <ul className="flex-1 overflow-y-auto py-1">
        {units.map((unit) => {
          const unitActive = unit.id === activeUnitId;
          const hasActiveLesson = unit.lessons.some((lesson) => lesson.id === activeLessonId);
          return (
            <li key={unit.id}>
              <button
                type="button"
                ref={unitActive && !hasActiveLesson ? activeRef : undefined}
                onClick={() => onSelectUnit(unit)}
                className={`flex w-full items-baseline justify-between gap-2 px-3 py-2 text-left text-sm font-bold transition hover:bg-gg-accent/10 ${
                  isReviewUnit(unit) ? "bg-gg-accent/10 text-gg-accent" : ""
                } ${unitActive ? "text-gg-accent" : ""}`}
              >
                <span className="[overflow-wrap:anywhere]">{unitLabel(unit)}</span>
                <span className="shrink-0 text-xs font-medium text-gg-muted">{unit.startPage}</span>
              </button>
              {unit.lessons.length ? (
                <ul>
                  {unit.lessons.map((lesson) => {
                    const active = lesson.id === activeLessonId;
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          ref={active ? activeRef : undefined}
                          onClick={() => onSelectLesson({ ...lesson, unit })}
                          aria-current={active ? "true" : undefined}
                          className={`flex w-full items-baseline justify-between gap-2 border-l-[3px] py-1.5 pr-3 pl-5 text-left text-sm transition hover:bg-gg-accent/10 ${
                            active ? "border-gg-accent bg-gg-accent/15 font-bold" : "border-transparent text-gg-muted"
                          }`}
                        >
                          <span className="min-w-0 [overflow-wrap:anywhere]">
                            {lesson.sectionTag ? (
                              <span className="block text-[11px] font-bold tracking-wide text-gg-accent uppercase">
                                {lesson.sectionTag}
                              </span>
                            ) : null}
                            {lesson.title}
                          </span>
                          <span className="shrink-0 text-xs text-gg-muted">{lesson.pdfPage}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default BookTocPanel;
