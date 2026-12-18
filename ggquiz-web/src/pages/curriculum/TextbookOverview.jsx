import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, ChevronRight } from "lucide-react";
import BackButton from "../../components/common/BackButton";
import ResourceActionDropdown from "../../components/common/ResourceActionDropdown";
import Book3D from "../../components/library/Book3D";
import { getTextbook } from "../../api/curriculumApi";
import { trackView } from "../../api/discoveryApi";
import { featureErrorMessage } from "../../api/featureError";
import { bookTypeOf, isReviewUnit } from "../../domain/textbook";
import { shelfPath } from "../../domain/bookshelf";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";
import ThematicLoader from "../../components/common/ThematicLoader";
import useZoomOpen, { isPlainClick } from "../../hooks/useZoomOpen";
import { playPageFlip } from "../../utils/pageFlipSound";
import { isUiSoundOn } from "../../utils/uiSound";

// Khớp transition của .gg-bookopen[data-opening] trong styles/book3d.css
const OPEN_MS = 950;

const rustle = (gain) => isUiSoundOn() && playPageFlip({ gain, length: gain < 0.2 ? 0.6 : 1 });

/**
 * Mở sách từ trang chi tiết: rê chuột vào ảnh sách hoặc nút "Mở sách PDF" thì góc bìa hé ra, sáng lên, kèm tiếng
 * giấy khẽ; bấm thì sách lao về phía người đọc, bìa lật hẳn rồi chuyển sang trình đọc.
 */
function useBookOpening(book) {
  const navigate = useNavigate();
  const [peek, setPeek] = useState(false);
  const { opening, open } = useZoomOpen({ duration: OPEN_MS, maxScale: 3 });
  const readPath = book ? `/curriculum/${book.id}/read` : "";
  const hover = (on) => {
    if (opening) return;
    if (on && !peek) rustle(0.14);
    setPeek(on);
  };
  const start = (event, element) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    rustle(0.32);
    open(book.id, element, () => navigate(readPath));
  };
  return { peek, opening, hover, start, readPath };
}

function UnitRow({ bookId, unit }) {
  const review = isReviewUnit(unit);
  const solved = unit.lessons.filter((lesson) => lesson.exerciseCount).length;
  return (
    <li className="mb-3 break-inside-avoid">
      <Link
        to={`/curriculum/${bookId}/unit/${unit.id}`}
        className={`flex items-center gap-3 border p-4 transition hover:border-gg-accent ${
          review ? "border-gg-accent/40 bg-gg-accent/10" : "border-gg-border bg-gg-panel"
        }`}
      >
        <span className="min-w-0 flex-1">
          <span className="font-display text-sm font-bold tracking-[0.1em] text-gg-accent uppercase">{unit.code}</span>
          {unit.title ? <span className="block font-bold [overflow-wrap:anywhere]">{unit.title}</span> : null}
          <span className="mt-0.5 block text-xs text-gg-muted">
            Trang {unit.startPage}
            {unit.lessons.length ? t(" · {length} mục", { length: unit.lessons.length }) : ""}
            {solved ? t(" · {solved} mục có lời giải", { solved }) : ""}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-gg-muted" />
      </Link>
    </li>
  );
}

function Overview({ bookId }) {
  const [book, setBook] = useState(null);
  const [error, setError] = useState("");
  const opener = useBookOpening(book);
  const bookRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    getTextbook(bookId)
      .then((data) => {
        if (cancelled) return;
        setBook(data);
        trackView("textbook", bookId);
      })
      .catch((err) => {
        if (!cancelled) setError(featureErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-4xl">
        <BackButton to={book ? shelfPath(book.bookshelfId) : FEATURES.library.path} />

        {error ? (
          <p role="alert" className="mt-8 text-sm font-semibold text-rose-600">
            {error}
          </p>
        ) : null}
        {!book && !error ? <ThematicLoader label={t("Đang tải sách...")} /> : null}

        {book ? (
          <>
            <header className="mt-5 flex flex-col gap-5 border border-gg-border bg-gg-panel p-5 sm:flex-row sm:items-center">
              {book.pdfUrl ? (
                <Link
                  to={opener.readPath}
                  ref={bookRef}
                  aria-label={t("Mở sách PDF")}
                  className="gg-bookopen w-32 shrink-0"
                  data-peek={opener.peek || undefined}
                  data-opening={opener.opening ? "" : undefined}
                  style={
                    opener.opening
                      ? { "--zx": `${opener.opening.x}px`, "--zy": `${opener.opening.y}px`, "--zs": opener.opening.scale }
                      : undefined
                  }
                  onPointerEnter={() => opener.hover(true)}
                  onPointerLeave={() => opener.hover(false)}
                  onFocus={() => opener.hover(true)}
                  onBlur={() => opener.hover(false)}
                  onClick={(event) => opener.start(event, event.currentTarget)}
                >
                  <Book3D book={book} />
                </Link>
              ) : (
                <span className="gg-bookcard w-32 !h-auto shrink-0">
                  <Book3D book={book} />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-extrabold [overflow-wrap:anywhere]">{book.title}</h1>
                <p className="mt-1 text-sm text-gg-muted">
                  {t(bookTypeOf(book))} · {gradeLabel(book.grade)} · {t(book.subject)}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {book.pdfUrl ? (
                    <Link
                      to={opener.readPath}
                      className="gg-btn-primary px-8 py-3 text-base"
                      onPointerEnter={() => opener.hover(true)}
                      onPointerLeave={() => opener.hover(false)}
                      onFocus={() => opener.hover(true)}
                      onBlur={() => opener.hover(false)}
                      onClick={(event) => opener.start(event, bookRef.current)}
                    >
                      <BookOpen className="h-5 w-5" />
                      {t("Mở sách PDF")}
                    </Link>
                  ) : (
                    <p className="text-sm text-gg-muted">{t("Sách này chưa có tệp PDF.")}</p>
                  )}
                  <ResourceActionDropdown
                    type="textbook"
                    variant="page"
                    resource={book}
                    onChange={(patch) => setBook((current) => ({ ...current, ...patch }))}
                  />
                </div>
              </div>
            </header>

            <h2 className="mt-8 mb-3 font-display text-sm font-bold tracking-[0.16em] text-gg-muted uppercase">
              {t("Mục lục")}
            </h2>
            {book.units.length ? (
              // Hai cột đọc từ trên xuống rồi sang phải, như mục lục sách in
              <ul className="gap-3 md:columns-2">
                {book.units.map((unit) => (
                  <UnitRow key={unit.id} bookId={book.id} unit={unit} />
                ))}
              </ul>
            ) : (
              <p className="gg-empty px-4 py-10 text-center text-sm text-gg-muted">
                {t("Mục lục của sách đang được biên soạn.")}
              </p>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}

function TextbookOverview() {
  const { id } = useParams();
  return <Overview key={id} bookId={id} />;
}

export default TextbookOverview;
