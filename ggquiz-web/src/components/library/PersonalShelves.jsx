import ShelfGrid from "./ShelfGrid";
import NoMatch from "../common/NoMatch";
import ThematicLoader from "../common/ThematicLoader";
import { Bookmark, Library } from "../icons";
import { BookGrid } from "../resources/ResourceGrids";
import { activeSort, shelfSortOptions, sortItems } from "../../domain/listSort";
import { bookSearchValues } from "../../domain/textbook";
import { matcher } from "../../domain/textSearch";
import usePersonalLibrary from "../../hooks/usePersonalLibrary";
import { t } from "../../i18n";

function SectionTitle({ id, title, count }) {
  return (
    <h2 id={id} className="font-display text-lg font-bold">
      {title} <span className="font-mono text-sm text-gg-muted">({count})</span>
    </h2>
  );
}

const EMPTY = {
  saved: {
    icon: Bookmark,
    get title() { return t("Bạn chưa lưu kệ sách hay sách nào"); },
    get hint() { return t("Mở menu “⋯” của một kệ sách hoặc một cuốn sách rồi chọn “Lưu”."); },
    get loading() { return t("Đang tải mục đã lưu..."); },
  },
  recent: {
    icon: Library,
    get title() { return t("Chưa có lịch sử xem gần đây"); },
    get hint() { return t("Kệ sách và sách bạn mở sẽ hiện ở đây."); },
    get loading() { return t("Đang tải kệ sách..."); },
  },
};

/** Thư viện Hogwarts, "Hiển thị: Đã lưu" hoặc "Gần đây": kệ sách và sách của riêng người xem. */
function PersonalShelves({ source, query, sort, returnFrom }) {
  const { data, error, retry, patch, remove } = usePersonalLibrary(source);
  const sortKey = activeSort(shelfSortOptions(source), sort);
  const emptyText = EMPTY[source];

  const matches = matcher(query);
  // Ở "Đã lưu", mục vừa bỏ lưu rời danh sách ngay
  const listed = (items) => (items || []).filter((item) => source !== "saved" || item.isSaved);
  const allShelves = listed(data?.shelves);
  const allBooks = listed(data?.books);
  const shelves = sortItems(
    query ? allShelves.filter((shelf) => matches(shelf.title, shelf.description)) : allShelves,
    sortKey
  );
  const books = sortItems(query ? allBooks.filter((book) => matches(...bookSearchValues(book))) : allBooks, sortKey);
  const empty = data && !allShelves.length && !allBooks.length;

  return (
    <div data-tour="shelf-list">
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
      {!data && !error ? <ThematicLoader label={emptyText.loading} /> : null}

      {empty ? (
        <div className="gg-empty mt-8 px-6 py-14 text-center">
          <emptyText.icon className="mx-auto h-8 w-8 text-gg-muted" />
          <p className="mt-3 font-bold">{emptyText.title}</p>
          <p className="mt-1 text-sm text-gg-muted">{emptyText.hint}</p>
        </div>
      ) : null}

      {shelves.length ? (
        <section className="mt-8" aria-labelledby="personal-shelves">
          <SectionTitle id="personal-shelves" title={t("Kệ sách")} count={shelves.length} />
          <ShelfGrid
            shelves={shelves}
            // Kệ vừa rời đi được ghi bằng chuỗi, còn mã kệ ở đây là số
            returnFrom={Number(returnFrom) || returnFrom}
            onChange={(id, change) => patch("shelves", id, change)}
            onDeleted={(id) => remove("shelves", id)}
          />
        </section>
      ) : null}

      {books.length ? (
        <section className="mt-10" aria-labelledby="personal-books">
          <SectionTitle id="personal-books" title={t("Sách")} count={books.length} />
          <BookGrid books={books} onChange={(book, change) => patch("books", book.id, change)} />
        </section>
      ) : null}

      {query && data && !empty && !shelves.length && !books.length ? (
        <div className="mt-8">
          <NoMatch query={query} />
        </div>
      ) : null}
    </div>
  );
}

export default PersonalShelves;
