import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import api, { getApiErrorMessage } from "../api/client";
import { listTextbooks } from "../api/curriculumApi";
import CardArt from "../components/common/CardArt";
import { Decks, ScrollText } from "../components/icons";
import BookCatalogCard from "../components/curriculum/BookCatalogCard";
import { AuthorName } from "../components/profile/UserIdentityBadge";
import { filterBooks } from "../domain/textbook";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

const EMPTY = { decks: [], scrolls: [], books: [], error: "" };

/** Tìm bộ thẻ (máy chủ), bí kíp và sách điện tử (lọc theo tên). Một nguồn lỗi thì hai nguồn kia vẫn hiện. */
async function search(q) {
  const needle = q.toLocaleLowerCase("vi");
  const [decks, scrolls, books] = await Promise.allSettled([
    api.get("/studysets/search", { params: { q } }).then(({ data }) => data.studySets || []),
    api
      .get("/exams", { params: { filter: "all" } })
      .then(({ data }) => (data.exams || []).filter((exam) => exam.title.toLocaleLowerCase("vi").includes(needle))),
    listTextbooks().then((list) => filterBooks(list, { query: q })),
  ]);
  const failed = [decks, scrolls, books].find((result) => result.status === "rejected");
  return {
    decks: decks.value || [],
    scrolls: scrolls.value || [],
    books: books.value || [],
    error: failed ? getApiErrorMessage(failed.reason) : "",
  };
}

function ResultCard({ index, art, artIcon, to, kind, title, description, meta }) {
  return (
    <div className="gg-card gg-agent p-5">
      <CardArt index={index} kind={art} icon={artIcon} />
      <Link to={to} aria-label={title} className="absolute inset-0" />
      <p className="text-xs font-semibold tracking-wide text-purple-600 uppercase">{kind}</p>
      <h3 className="mt-2 line-clamp-2 text-lg font-bold">{title}</h3>
      {description ? <p className="mt-2 line-clamp-2 text-sm text-gg-muted">{description}</p> : null}
      <p className="mt-4 text-sm text-gg-muted">{meta}</p>
    </div>
  );
}

function Section({ title, items, className = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3", children }) {
  if (!items.length) return null;
  return (
    <section className="mb-8">
      <h2 className="mb-3 font-display text-lg font-bold">
        {title} <span className="font-mono text-sm text-gg-muted">({items.length})</span>
      </h2>
      <div className={`grid gap-4 ${className}`}>{items.map(children)}</div>
    </section>
  );
}

function SearchResults() {
  const [searchParams] = useSearchParams();
  const q = (searchParams.get("q") || "").trim();
  const [result, setResult] = useState({ q: "", ...EMPTY });

  useEffect(() => {
    if (!q) return undefined;
    let cancelled = false;
    search(q).then((found) => {
      if (!cancelled) setResult({ q, ...found });
    });
    return () => {
      cancelled = true;
    };
  }, [q]);

  const loading = Boolean(q) && result.q !== q;
  const { decks, scrolls, books, error } = loading ? EMPTY : result;
  const total = decks.length + scrolls.length + books.length;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6">
          <h1 className="text-2xl font-extrabold">{t("Kết quả tìm kiếm")}</h1>
          <p className="mt-1 text-sm text-gg-muted">
            {q ? (
              <>
                {t("Từ khóa:")}{" "}<span className="font-semibold text-purple-700">“{q}”</span>
              </>
            ) : (
              t("Nhập từ khóa trên thanh tìm kiếm rồi nhấn Enter")
            )}
          </p>
        </header>

        {!q ? (
          <div className="gg-empty px-8 py-16 text-center">
            <Search className="mx-auto h-8 w-8 text-gg-muted" />
            <p className="mt-3 text-sm text-gg-muted">{t("Chưa có từ khóa tìm kiếm.")}</p>
          </div>
        ) : loading ? (
          <ThematicLoader label={t("Đang tìm kiếm...")} />
        ) : (
          <>
            {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
            {!total && !error ? (
              <div className="gg-empty px-8 py-16 text-center">
                <p className="text-lg font-bold">{t("Không tìm thấy kết quả nào cho: {q}", { q })}</p>
                <p className="mt-2 text-sm text-gg-muted">{t("Thử từ khóa khác hoặc tạo bộ thẻ mới.")}</p>
                <Link to="/create-set" className="gg-btn-primary mt-6 px-5 py-2.5 text-sm">
                  {t("Tạo bộ thẻ")}
                </Link>
              </div>
            ) : null}
            <Section title={t("Bộ thẻ")} items={decks}>
              {(item, index) => (
                <ResultCard
                  key={item.id}
                  index={index}
                  art="DECK"
                  artIcon={Decks}
                  to={`/set/${item.id}`}
                  kind={t("Bộ thẻ")}
                  title={item.title}
                  description={item.description}
                  meta={
                    <>
                      {t("{cardCount} thuật ngữ ·", { cardCount: item.cardCount })}{" "}<AuthorName user={item.user} />
                    </>
                  }
                />
              )}
            </Section>
            <Section title={t("Bí kíp")} items={scrolls}>
              {(item, index) => (
                <ResultCard
                  key={item.id}
                  index={index}
                  art="EXAM"
                  artIcon={ScrollText}
                  to={`/exams/${item.id}`}
                  kind={t("Bí kíp")}
                  title={item.title}
                  description={item.description}
                  meta={
                    <>
                      {t("{value} phút", { value: item.durationMinutes || 45 })} · <AuthorName user={item.user} />
                    </>
                  }
                />
              )}
            </Section>
            <Section title={t("Sách điện tử")} items={books} className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {(book) => <BookCatalogCard key={book.id} book={book} />}
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

export default SearchResults;
