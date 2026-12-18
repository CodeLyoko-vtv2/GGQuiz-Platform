import { t } from "../../../i18n";

const cellClass = (isCurrent, answered) =>
  `flex h-10 items-center justify-center rounded-lg text-sm font-bold transition ${
    isCurrent
      ? "bg-white text-blue-700 ring-2 ring-blue-500"
      : answered
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
  }`;

/**
 * Bảng "Danh sách câu hỏi" của phòng thi. Đề nhiều phần thi thì số câu được nhóm theo phần;
 * bấm một số là sang đúng phần chứa câu đó và cuộn tới câu.
 */
function QuestionPalette({ questions, pages, currentIndex, isAnswered, onSelect, legend = true }) {
  const grouped = pages.length > 1;
  const cell = (index) => (
    <button
      key={questions[index].id}
      type="button"
      onClick={() => onSelect(index)}
      aria-current={index === currentIndex ? "true" : undefined}
      aria-label={t("Câu {number}", { number: index + 1 })}
      className={cellClass(index === currentIndex, isAnswered(questions[index]))}
    >
      {index + 1}
    </button>
  );

  return (
    <div>
      <p className="mb-3 text-sm font-bold text-gray-800">{t("Danh sách câu hỏi")}</p>
      {grouped ? (
        <div className="space-y-3">
          {pages.map((page, pageIndex) => (
            <div key={page.key}>
              <p className="mb-1.5 truncate text-[11px] font-bold tracking-wide text-gray-500 uppercase" title={page.title}>
                {t("Phần {number}", { number: pageIndex + 1 })}
                {page.title ? ` · ${page.title}` : ""}
              </p>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">{page.indexes.map(cell)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">{questions.map((_, index) => cell(index))}</div>
      )}
      {legend ? (
        <div className="mt-4 space-y-1.5 text-xs text-gray-500">
          <p>
            <span className="mr-2 inline-block h-3 w-3 rounded bg-gray-100" />
            {t("Chưa trả lời")}
          </p>
          <p>
            <span className="mr-2 inline-block h-3 w-3 rounded bg-blue-600" />
            {t("Đã trả lời")}
          </p>
          <p>
            <span className="mr-2 inline-block h-3 w-3 rounded ring-2 ring-blue-500" />
            {t("Đang xem")}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default QuestionPalette;
