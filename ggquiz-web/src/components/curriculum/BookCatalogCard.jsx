import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { mediaUrl } from "../../api/client";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";

/** Thẻ sách vuông cạnh: bìa, tên, loại và nhãn nội dung. */
function BookCatalogCard({ book }) {
  return (
    <Link
      to={`/curriculum/${book.id}`}
      className="group flex h-full flex-col border border-gg-border bg-gg-panel transition hover:border-gg-accent"
    >
      <div className="relative aspect-[3/4] overflow-hidden border-b border-gg-border bg-gg-input">
        {book.coverUrl ? (
          <img
            src={mediaUrl(book.coverUrl)}
            alt={t("Bìa sách {title}", { title: book.title })}
            loading="lazy"
            className="h-full w-full object-cover transition group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center text-gg-muted">
            <BookOpen className="h-10 w-10 text-gg-accent" />
            <span className="line-clamp-3 text-sm font-bold">{book.title}</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h2 className="line-clamp-2 text-sm font-bold leading-snug [overflow-wrap:anywhere] group-hover:text-gg-accent">
          {book.title}
        </h2>
        <p className="text-xs text-gg-muted">
          {t(book.subtitle)} · {gradeLabel(book.grade)}
        </p>
        <span className="mt-auto self-start border border-gg-accent px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wide text-gg-accent uppercase">
          {book.pdfUrl ? t("PDF + Lời giải") : t("Lời giải")}
        </span>
      </div>
    </Link>
  );
}

export default BookCatalogCard;
