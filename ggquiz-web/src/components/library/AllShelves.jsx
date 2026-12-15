import ShelfGrid from "./ShelfGrid";
import NoMatch from "../common/NoMatch";
import ThematicLoader from "../common/ThematicLoader";
import useAutoTour from "../tour/useAutoTour";
import { Library } from "../icons";
import { BookGrid } from "../resources/ResourceGrids";
import { UNSHELVED_ID } from "../../domain/bookshelf";
import { activeSort, shelfSortOptions, sortItems } from "../../domain/listSort";
import { bookSearchValues } from "../../domain/textbook";
import { matcher } from "../../domain/textSearch";
import useLibrary from "../../hooks/useLibrary";
import { t } from "../../i18n";

/** "Sách chưa xếp kệ" không phải một kệ thật nên luôn đứng cuối. */
function sortShelves(shelves, key) {
  const loose = shelves.filter((shelf) => shelf.id === UNSHELVED_ID);
  return [...sortItems(shelves.filter((shelf) => shelf.id !== UNSHELVED_ID), key), ...loose];
}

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

/** Thư viện Hogwarts, "Hiển thị: Tất cả": mọi kệ đã công bố; đang tìm thì thêm các sách khớp. */
function AllShelves({ query, sort, returnFrom }) {
  const { shelves, error, retry, patchShelf, removeShelf } = useLibrary();
  useAutoTour("library", Boolean(shelves));

  const sortKey = activeSort(shelfSortOptions("all"), sort);
  const ordered = shelves ? sortShelves(shelves, sortKey) : null;
  const found = query && ordered ? searchLibrary(ordered, query) : null;

  return (
    <>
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
          <ShelfGrid shelves={ordered} returnFrom={returnFrom} onChange={patchShelf} onDeleted={removeShelf} />
        ) : null}
        {found?.shelves.length ? (
          <ShelfGrid shelves={found.shelves} onChange={patchShelf} onDeleted={removeShelf} />
        ) : null}
      </div>
      {found?.books.length ? (
        <section className="mt-10" aria-labelledby="found-books">
          <h2 id="found-books" className="mb-2 font-display text-lg font-bold">
            {t("Sách")} <span className="font-mono text-sm text-gg-muted">({found.books.length})</span>
          </h2>
          <BookGrid books={sortItems(found.books, sortKey)} />
        </section>
      ) : null}
      {found && !found.shelves.length && !found.books.length ? (
        <div className="mt-8">
          <NoMatch query={query} />
        </div>
      ) : null}
    </>
  );
}

export default AllShelves;
