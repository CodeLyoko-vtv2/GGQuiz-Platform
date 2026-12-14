import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { BookOpen, ChevronRight } from "lucide-react";
import BackButton from "../../components/common/BackButton";
import ResourceActionDropdown from "../../components/common/ResourceActionDropdown";
import { getTextbook } from "../../api/curriculumApi";
import { trackView } from "../../api/discoveryApi";
import { mediaUrl } from "../../api/client";
import { featureErrorMessage } from "../../api/featureError";
import { isReviewUnit } from "../../domain/textbook";
import { shelfPath } from "../../domain/bookshelf";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";
import ThematicLoader from "../../components/common/ThematicLoader";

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
              <div className="flex h-44 w-32 shrink-0 items-center justify-center overflow-hidden border border-gg-border bg-gg-input">
                {book.coverUrl ? (
                  <img src={mediaUrl(book.coverUrl)} alt={t("Bìa sách {title}", { title: book.title })} className="h-full w-full object-cover" />
                ) : (
                  <BookOpen className="h-10 w-10 text-gg-accent" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-extrabold [overflow-wrap:anywhere]">{book.title}</h1>
                <p className="mt-1 text-sm text-gg-muted">
                  {t(book.subtitle)} · {gradeLabel(book.grade)} · {t(book.subject)}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {book.pdfUrl ? (
                    <Link to={`/curriculum/${book.id}/read`} className="gg-btn-primary px-8 py-3 text-base">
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
