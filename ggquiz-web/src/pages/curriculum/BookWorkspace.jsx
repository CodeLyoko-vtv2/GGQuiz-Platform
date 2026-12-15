import { useCallback, useState, useEffect } from "react";
import { AD_PLACEMENTS } from "../../ads/adConfig";
import { showInterstitial } from "../../ads/interstitial";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { ChevronRight, FileText, Lightbulb, PanelLeftOpen } from "lucide-react";
import { getApiErrorMessage, isTokenValid } from "../../api/client";
import { reportBookPages } from "../../api/progressApi";
import BackButton from "../../components/common/BackButton";
import BookPdfViewer from "../../components/curriculum/BookPdfViewer";
import BookTocPanel from "../../components/curriculum/BookTocPanel";
import InteractiveSolutionView from "../../components/curriculum/InteractiveSolutionView";
import useBookReader from "../../hooks/useBookReader";
import useLessonContent from "../../hooks/useLessonContent";
import { unitLabel } from "../../domain/textbook";
import { FEATURES } from "../../domain/features";
import { solvedLessonsOnPages } from "../../utils/lessonPageMatcher";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";
import StageBar from "../../components/roadmap/StageBar";

// Dưới mức này mục lục phủ lên trang sách nên mặc định đóng
const WIDE_SCREEN = "(min-width: 1024px)";

const MODES = [
  { id: "pdf", get label() { return t("Xem sách PDF"); }, icon: FileText },
  { id: "solution", get label() { return t("Xem lời giải chi tiết"); }, icon: Lightbulb },
];

// Mỗi tiểu mục có lời giải trên các trang đang mở một nút; hai mục trở lên thì ghi tên để phân biệt
function SolutionButtons({ lessons, onOpen }) {
  return (
    <div className="flex w-max flex-col items-center gap-2">
      {lessons.map((lesson) => (
        <button
          key={lesson.id}
          type="button"
          onClick={() => onOpen(lesson)}
          title={lesson.title || lesson.sectionTag}
          className="gg-btn-primary gg-pop-in px-4 py-3 text-sm"
        >
          <Lightbulb className="h-4 w-4" />
          {t("Xem lời giải mục này")}
          {lessons.length > 1 ? (
            <span className="max-w-40 truncate text-xs font-medium normal-case opacity-80">
              {lesson.sectionTag || lesson.title}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** Không gian học của một cuốn sách: sách PDF hoặc lời giải, kèm mục lục bên trái. */
function BookWorkspace() {
  const reader = useBookReader();
  const { book, units, unit, lesson, mode } = reader;
  // Mở chế độ xem sách PDF (từ mục lục hay từ nút đổi chế độ)
  const pdfOpen = mode === "pdf" && Boolean(book?.pdfUrl);
  useEffect(() => {
    if (pdfOpen) showInterstitial(AD_PLACEMENTS.bookOpen);
  }, [pdfOpen]);
  const [tocOpen, setTocOpen] = useState(() => window.matchMedia(WIDE_SCREEN).matches);
  const [lastPage, setLastPage] = useState(0);
  const { content, error, retry } = useLessonContent(book?.id, mode === "solution" ? lesson?.id : null);
  const bookId = book?.id;
  // Đọc hết sách được thưởng một lần; máy chủ giữ các trang đã đọc
  const reportRead = useCallback(
    (pages, numPages) => {
      if (!bookId || !isTokenValid()) return;
      reportBookPages(bookId, pages, numPages).catch((requestError) => {
        toast.error(t("Chưa lưu được tiến độ đọc: {message}", { message: getApiErrorMessage(requestError) }), {
          id: "book-progress",
        });
      });
    },
    [bookId]
  );

  if (!book) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-gg-bg px-6 text-center text-gg-text">
        {reader.error ? (
          <>
            <p role="alert" className="text-sm font-semibold text-rose-600">
              {reader.error}
            </p>
            <Link to="/curriculum" className="gg-btn px-4 py-2 text-sm">
              {FEATURES.library.label}
            </Link>
          </>
        ) : (
          <ThematicLoader label={t("Đang mở sách...")} />
        )}
      </div>
    );
  }

  const closeIfOverlay = () => {
    if (!window.matchMedia(WIDE_SCREEN).matches) setTocOpen(false);
  };
  const selectLesson = (target) => {
    reader.openLesson(target);
    closeIfOverlay();
  };
  const selectUnit = (target) => {
    const first = target.lessons[0];
    if (first) selectLesson({ ...first, unit: target });
    else {
      reader.setPage(target.startPage);
      closeIfOverlay();
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-gg-bg text-gg-text">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gg-border bg-gg-panel px-3 py-2">
        {/* Bề ngang tối thiểu để màn hình hẹp đẩy nút chế độ xuống dòng thay vì đè lên nhau */}
        <div className="flex min-w-48 flex-1 items-center gap-2">
          <BackButton to={`/curriculum/${book.id}`} title={t("Về mục lục sách")} />
          {tocOpen ? null : (
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              className="gg-btn shrink-0 p-2"
              aria-label={t("Mở mục lục")}
              title={t("Mở mục lục")}
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <nav aria-label={t("Vị trí trong sách")} className="min-w-0 text-sm">
            <ol className="flex min-w-0 items-center gap-1">
              <li className="min-w-0 truncate font-bold">
                <Link to={`/curriculum/${book.id}`} className="hover:text-gg-accent">
                  {book.title}
                </Link>
              </li>
              {unit ? (
                <li className="flex min-w-0 items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gg-muted" />
                  <span className="truncate">{unitLabel(unit)}</span>
                </li>
              ) : null}
              {lesson ? (
                <li className="hidden min-w-0 items-center gap-1 md:flex">
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-gg-muted" />
                  <span className="truncate text-gg-muted">{lesson.sectionTag || lesson.title}</span>
                </li>
              ) : null}
            </ol>
          </nav>
        </div>
        <div role="group" aria-label={t("Chế độ xem")} className="flex shrink-0">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => reader.setMode(id)}
              aria-pressed={mode === id}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-display text-sm font-bold tracking-wide uppercase transition ${
                mode === id
                  ? "border-gg-accent bg-gg-accent text-gg-on-accent"
                  : "border-gg-border text-gg-muted hover:text-gg-text"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </header>

      <StageBar
        lastPage={mode === "pdf" && book.pdfUrl ? lastPage || reader.page : reader.page}
        totalPages={reader.numPages}
        className="border-x-0 border-t-0"
      />

      <div className="relative flex min-h-0 flex-1">
        {tocOpen ? (
          <BookTocPanel
            units={units}
            activeUnitId={unit?.id}
            activeLessonId={lesson?.id}
            onSelectUnit={selectUnit}
            onSelectLesson={selectLesson}
            onClose={() => setTocOpen(false)}
          />
        ) : null}

        <main className="min-w-0 flex-1">
          {mode === "solution" ? (
            <InteractiveSolutionView
              subject={book.subject}
              lesson={lesson}
              lessons={reader.lessons}
              content={content}
              error={error}
              onRetry={retry}
              onOpenLesson={selectLesson}
            />
          ) : book.pdfUrl ? (
            <BookPdfViewer
              pdfUrl={book.pdfUrl}
              page={reader.page}
              numPages={reader.numPages}
              zoom={reader.zoom}
              onLoad={reader.registerPdf}
              onPageChange={reader.setPage}
              onZoomChange={reader.setZoom}
              onLastPageChange={setLastPage}
              onRead={reportRead}
              overlay={(openPageList) => (
                <SolutionButtons
                  lessons={solvedLessonsOnPages(reader.lessons, openPageList)}
                  onOpen={(target) => reader.openLesson(target, "solution", reader.page)}
                />
              )}
            />
          ) : (
            <p className="px-6 py-16 text-center text-sm text-gg-muted">
              {t("Sách này chưa có tệp PDF. Chọn “Xem lời giải chi tiết” để học theo từng bài.")}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

export default BookWorkspace;
