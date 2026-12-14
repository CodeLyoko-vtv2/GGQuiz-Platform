import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import BackButton from "../../components/common/BackButton";
import HudDivider from "../../components/common/HudDivider";
import LocalSearch from "../../components/common/LocalSearch";
import NoMatch from "../../components/common/NoMatch";
import ResourceActionDropdown from "../../components/common/ResourceActionDropdown";
import ThematicLoader from "../../components/common/ThematicLoader";
import { Bookmark } from "../../components/icons";
import ShelfGrid from "../../components/library/ShelfGrid";
import { BookGrid } from "../../components/resources/ResourceGrids";
import { FEATURES } from "../../domain/features";
import { bookSearchValues } from "../../domain/textbook";
import { matcher } from "../../domain/textSearch";
import useSavedLibrary from "../../hooks/useSavedLibrary";
import { t } from "../../i18n";

function SectionTitle({ id, title, count }) {
  return (
    <h2 id={id} className="font-display text-lg font-bold">
      {title} <span className="font-mono text-sm text-gg-muted">({count})</span>
    </h2>
  );
}

/** /curriculum/saved: kệ sách và sách điện tử đã lưu. */
function SavedLibrary() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { data, error, retry, patch, remove } = useSavedLibrary();
  const [query, setQuery] = useState("");

  const matches = matcher(query);
  // Mục vừa bỏ lưu rời danh sách ngay
  const saved = (items) => (items || []).filter((item) => item.isSaved);
  const allShelves = saved(data?.shelves);
  const allBooks = saved(data?.books);
  const shelves = query ? allShelves.filter((shelf) => matches(shelf.title, shelf.description)) : allShelves;
  const books = query ? allBooks.filter((book) => matches(...bookSearchValues(book))) : allBooks;
  const empty = data && !allShelves.length && !allBooks.length;

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <BackButton data-sfx="hover" onClick={() => navigate(FEATURES.library.path)} />
        <header className="mt-5">
          <h1 className="text-3xl font-bold tracking-tight">{t("Kệ và sách đã lưu")}</h1>
          <p className="mt-1 text-sm text-gg-muted">
            {t("Những kệ sách và sách điện tử bạn đã lưu, mới lưu đứng trước.")}
          </p>
        </header>
        <HudDivider className="mt-5" />
        {data && !empty ? (
          <LocalSearch className="mt-4" onSearch={setQuery} placeholder={t("Tìm trong mục đã lưu...")} />
        ) : null}

        {error ? (
          <div className="mt-8 text-sm">
            <p role="alert" className="font-semibold text-rose-600">
              {error}
            </p>
            <button type="button" onClick={retry} className="gg-btn mt-3 px-3 py-1.5 text-sm">
              {t("Thử lại")}
            </button>
          </div>
        ) : null}
        {!data && !error ? <ThematicLoader label={t("Đang tải mục đã lưu...")} /> : null}

        {empty ? (
          <div className="gg-empty mt-8 px-6 py-14 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-gg-muted" />
            <p className="mt-3 font-bold">{t("Bạn chưa lưu kệ sách hay sách điện tử nào")}</p>
            <p className="mt-1 text-sm text-gg-muted">{t("Mở menu “⋯” của một kệ sách hoặc một cuốn sách rồi chọn “Lưu”.")}</p>
            <Link to={FEATURES.library.path} className="gg-btn-primary mt-6 inline-block px-6 py-3 text-sm">
              {FEATURES.library.label}
            </Link>
          </div>
        ) : null}

        {shelves.length ? (
          <section className="mt-8" aria-labelledby="saved-shelves">
            <SectionTitle id="saved-shelves" title={t("Kệ sách")} count={shelves.length} />
            <ShelfGrid
              shelves={shelves}
              returnFrom={state?.fromShelf}
              returnTo="/curriculum/saved"
              onChange={(id, change) => patch("shelves", id, change)}
              onDeleted={(id) => remove("shelves", id)}
            />
          </section>
        ) : null}

        {books.length ? (
          <section className="mt-10" aria-labelledby="saved-books">
            <SectionTitle id="saved-books" title={t("Sách điện tử")} count={books.length} />
            <BookGrid
              books={books}
              menuFor={(book) => (
                <ResourceActionDropdown
                  type="textbook"
                  variant="page"
                  resource={book}
                  onChange={(change) => patch("books", book.id, change)}
                />
              )}
            />
          </section>
        ) : null}

        {query && !empty && !shelves.length && !books.length ? (
          <div className="mt-8">
            <NoMatch query={query} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default SavedLibrary;
