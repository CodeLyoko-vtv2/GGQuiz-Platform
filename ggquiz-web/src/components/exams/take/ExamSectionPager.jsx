import { forwardRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { t } from "../../../i18n";

/**
 * Thanh chuyển trang theo "Phần thi" của phòng thi: "Phần 1 / 3", tên phần, nút sang phần trước / sau và một
 * nút số cho từng phần (đủ câu đã làm thì tô đậm). Ẩn khi đề chỉ có một phần.
 */
const ExamSectionPager = forwardRef(function ExamSectionPager({ pages, pageIndex, onPage, isAnswered }, ref) {
  if (pages.length <= 1) return <div ref={ref} />;
  const page = pages[pageIndex];

  return (
    <nav
      ref={ref}
      aria-label={t("Chuyển phần thi")}
      className="mb-4 scroll-mt-4 rounded-2xl border border-gray-200 bg-white px-3 py-3 shadow-sm sm:px-4"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPage(pageIndex - 1)}
          disabled={pageIndex === 0}
          aria-label={t("Phần trước")}
          className="gg-tool inline-flex h-9 w-9 shrink-0 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="font-display text-sm font-extrabold tracking-wide text-gg-accent-text uppercase">
            {t("Phần {current} / {total}", { current: pageIndex + 1, total: pages.length })}
          </p>
          {page?.title ? <p className="truncate text-xs font-semibold text-gg-muted">{page.title}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => onPage(pageIndex + 1)}
          disabled={pageIndex >= pages.length - 1}
          aria-label={t("Phần sau")}
          className="gg-tool inline-flex h-9 w-9 shrink-0 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {pages.map((item, index) => {
          const done = item.indexes.every(isAnswered);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onPage(index)}
              aria-current={index === pageIndex ? "step" : undefined}
              title={item.title || t("Phần {number}", { number: index + 1 })}
              className={`gg-exam-part ${index === pageIndex ? "is-current" : ""} ${done ? "is-done" : ""}`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </nav>
  );
});

export default ExamSectionPager;
