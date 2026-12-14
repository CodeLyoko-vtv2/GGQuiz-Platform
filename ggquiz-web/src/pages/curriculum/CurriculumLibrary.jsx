import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bookmark, Library } from "../../components/icons";
import HudDivider from "../../components/common/HudDivider";
import ShelfGrid from "../../components/library/ShelfGrid";
import useLibrary from "../../hooks/useLibrary";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";
import TourButton from "../../components/tour/TourButton";
import useAutoTour from "../../components/tour/useAutoTour";
import LocalSearch from "../../components/common/LocalSearch";
import NoMatch from "../../components/common/NoMatch";
import { BookGrid } from "../../components/resources/ResourceGrids";
import { bookSearchValues } from "../../domain/textbook";
import { matcher } from "../../domain/textSearch";

/** Kệ và sách khớp chuỗi tìm. Kệ khớp theo tên / mô tả hoặc vì có sách khớp bên trong. */
function searchLibrary(shelves, query) {
  const matches = matcher(query);
  const books = [];
  const found = shelves.filter((shelf) => {
    const inside = (shelf.books || []).filter((book) => matches(...bookSearchValues(book), shelf.title));
    books.push(...inside);
    return inside.length > 0 || matches(shelf.title, shelf.description);
  });
  return { shelves: found, books };
}

/** /curriculum: Thư viện Hogwarts, mỗi kệ một thẻ. */
function CurriculumLibrary() {
  const { state } = useLocation();
  const { shelves, error, retry, patchShelf, removeShelf } = useLibrary();
  useAutoTour("library", Boolean(shelves));
  const [query, setQuery] = useState("");
  const found = query && shelves ? searchLibrary(shelves, query) : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight">{FEATURES.library.label}</h1>
            <p className="mt-1 text-sm text-gg-muted">{t("Chọn một kệ sách để mở các sách điện tử bên trong.")}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-stretch gap-2">
            <TourButton id="library" />
            <Link to="/curriculum/saved" className="gg-btn inline-flex items-center gap-2 px-4 py-2 text-sm">
              <Bookmark className="h-4 w-4" />
              {t("Đã lưu")}
            </Link>
          </div>
        </header>
        <HudDivider className="mt-5" />
        {shelves?.length ? (
          <LocalSearch className="mt-4" onSearch={setQuery} placeholder={t("Tìm theo tên sách, kệ sách, loại sách...")} />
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
        {!shelves && !error ? <ThematicLoader label={t("Đang tải kệ sách...")} /> : null}

        {shelves && !shelves.length ? (
          <div className="gg-empty mt-8 px-6 py-14 text-center">
            <Library className="mx-auto h-8 w-8 text-gg-muted" />
            <p className="mt-3 font-bold">{t("Thư viện Hogwarts chưa có kệ sách nào")}</p>
            <p className="mt-1 text-sm text-gg-muted">{t("Sách sẽ hiện ở đây sau khi được công bố.")}</p>
          </div>
        ) : null}

        <div data-tour="shelf-list">
          {!found && shelves?.length ? (
            <ShelfGrid shelves={shelves} returnFrom={state?.fromShelf} onChange={patchShelf} onDeleted={removeShelf} />
          ) : null}
          {found?.shelves.length ? (
            <ShelfGrid shelves={found.shelves} onChange={patchShelf} onDeleted={removeShelf} />
          ) : null}
        </div>
        {found?.books.length ? (
          <section className="mt-10" aria-labelledby="found-books">
            <h2 id="found-books" className="mb-2 font-display text-lg font-bold">
              {t("Sách điện tử")} <span className="font-mono text-sm text-gg-muted">({found.books.length})</span>
            </h2>
            <BookGrid books={found.books} />
          </section>
        ) : null}
        {found && !found.shelves.length && !found.books.length ? (
          <div className="mt-8">
            <NoMatch query={query} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default CurriculumLibrary;
