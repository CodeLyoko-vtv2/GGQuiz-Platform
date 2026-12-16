import { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion as Motion, useReducedMotion } from "framer-motion";
import { BookOpen, Search } from "lucide-react";
import BackButton from "../../components/common/BackButton";
import BookCatalogCard from "../../components/curriculum/BookCatalogCard";
import ShelfActions from "../../components/library/ShelfActions";
import StageBar from "../../components/roadmap/StageBar";
import { trackView } from "../../api/discoveryApi";
import { UNSHELVED_ID } from "../../domain/bookshelf";
import useLibrary from "../../hooks/useLibrary";
import useRememberedChoice from "../../hooks/useRememberedChoice";
import { ALL_GRADES, ALL_TYPES, BOOK_TYPE_FILTERS, filterBooks } from "../../domain/textbook";
import { activeGrade, gradeChoices } from "../../domain/bookGrades";
import LibraryFilterDropdown from "../../components/LibraryFilterDropdown";
import ListToolbar from "../../components/common/ListToolbar";
import SortDropdown from "../../components/common/SortDropdown";
import { BOOK_SORT_OPTIONS, activeSort, sortItems } from "../../domain/listSort";
import { gradeLabel } from "../../domain/dataLabels";
import { FEATURES } from "../../domain/features";
import { playUiSound } from "../../utils/uiSound";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

const LEAVE_MS = 280;

/**
 * Lưới sách của một kệ: lọc theo khối lớp và tên (nằm trên đường dẫn), loại sách và cách xếp (nhớ lại).
 * Nút khối lớp: "Tất cả", danh sách cố định, rồi mỗi khối lớp tự nhập của sách trên kệ một nút riêng.
 */
function ShelfBooks({ shelfId, books }) {
  const [params, setParams] = useSearchParams();
  const grades = gradeChoices(books.map((book) => book.grade));
  const grade = activeGrade(params.get("grade"), grades);
  // Loại sách nhớ riêng từng kệ: kệ khác có thể không có loại đó
  const [type, setType] = useRememberedChoice(`shelf.${shelfId}.type`, {
    fallback: ALL_TYPES,
    allowed: BOOK_TYPE_FILTERS,
  });
  const [chosenSort, setSort] = useRememberedChoice("books.sort");
  const sort = activeSort(BOOK_SORT_OPTIONS, chosenSort);
  const query = params.get("q") || "";
  const searchRef = useRef(null);

  // Địa chỉ đổi do bấm menu hay Quay lại thì ô tìm kiếm đổi theo; đang gõ thì giữ nguyên chữ
  useEffect(() => {
    const input = searchRef.current;
    if (input && input !== document.activeElement) input.value = query;
  }, [query]);

  const update = (key, value) => {
    // window.location đổi ngay, còn params của router cập nhật trễ một nhịp nên gõ nhanh sẽ mất chữ
    const next = new URLSearchParams(window.location.search);
    if (value && value !== ALL_GRADES) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const visible = sortItems(filterBooks(books, { grade, type, query }), sort);
  const typeOptions = BOOK_TYPE_FILTERS.map((key) => ({ key, label: t(key) }));

  return (
    <>
      <div role="group" aria-label={t("Lọc theo khối lớp")} className="mt-5 flex flex-wrap gap-1.5">
        {[ALL_GRADES, ...grades].map((item) => (
          <button
            key={item}
            type="button"
            data-sfx
            onClick={() => update("grade", item)}
            aria-pressed={grade === item}
            className={`border px-3 py-1.5 text-sm font-semibold transition ${
              grade === item
                ? "border-gg-accent bg-gg-accent text-gg-on-accent"
                : "border-gg-border text-gg-muted hover:border-gg-accent hover:text-gg-text"
            }`}
          >
            {gradeLabel(item)}
          </button>
        ))}
      </div>

      <ListToolbar
        className="mt-3"
        search={
          <label className="relative block w-full sm:w-[28rem] sm:max-w-full">
            <span className="sr-only">{t("Tìm theo tên sách")}</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gg-muted" />
            <input
              ref={searchRef}
              type="search"
              defaultValue={query}
              onChange={(event) => update("q", event.target.value)}
              placeholder={t("Tìm theo tên sách...")}
              className="w-full border border-gg-border py-2.5 pr-3 pl-10 text-sm outline-none focus:border-gg-accent"
            />
          </label>
        }
      >
        <LibraryFilterDropdown
          value={type}
          onChange={setType}
          options={typeOptions}
          prefix={t("Loại sách:")}
        />
        <SortDropdown value={sort} onChange={setSort} options={BOOK_SORT_OPTIONS} />
      </ListToolbar>

      {visible.length ? (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((book) => (
            <li key={book.id}>
              <BookCatalogCard book={book} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="gg-empty mt-8 px-6 py-14 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-gg-muted" />
          <p className="mt-3 font-bold">{books.length ? t("Không tìm thấy sách phù hợp") : t("Kệ này chưa có sách")}</p>
          <p className="mt-1 text-sm text-gg-muted">
            {books.length ? t("Thử đổi khối lớp, loại sách hoặc từ khóa.") : t("Sách sẽ hiện ở đây sau khi được công bố.")}
          </p>
        </div>
      )}
    </>
  );
}

/** /curriculum/shelves/:shelfId: bên trong một kệ sách. */
function Shelf({ shelfId }) {
  const navigate = useNavigate();
  const fromLibrary = useLocation().state?.fromLibrary;
  const reducedMotion = useReducedMotion();
  const { shelves, error, retry, patchShelf, removeShelf } = useLibrary();
  const [leaving, setLeaving] = useState(false);
  const timer = useRef(null);
  const shelf = shelves?.find((item) => item.id === shelfId);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Lượt xem kệ cho bảng xếp hạng; kệ ảo "chưa xếp kệ" không tính
  const viewedId = shelf && shelf.id !== UNSHELVED_ID ? shelf.id : null;
  useEffect(() => {
    if (viewedId) trackView("bookshelf", viewedId);
  }, [viewedId]);

  const back = () => {
    if (leaving) return;
    playUiSound("close");
    const go = () => navigate(FEATURES.library.path, { state: { fromShelf: shelfId } });
    if (reducedMotion) {
      go();
      return;
    }
    setLeaving(true);
    timer.current = setTimeout(go, LEAVE_MS);
  };

  // Kệ đã bị xóa hoặc ẩn: về Hầm ngục cổ ngữ
  if (shelves && !shelf) return <Navigate to={FEATURES.library.path} replace />;

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <Motion.div
        className="mx-auto max-w-6xl"
        initial={fromLibrary && !reducedMotion ? { opacity: 0, scale: 1.06 } : false}
        animate={leaving ? { opacity: 0, scale: 0.86 } : { opacity: 1, scale: 1 }}
        transition={{ duration: LEAVE_MS / 1000, ease: "easeOut" }}
      >
        <BackButton data-sfx="hover" onClick={back} />
        {/* Mở từ một chặng của hành trang: nhắc chặng đang học, đánh dấu hoàn thành và về lộ trình */}
        <StageBar className="mt-3" />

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

        {shelf ? (
          <>
            <header className="mt-5 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-3xl font-bold tracking-tight [overflow-wrap:anywhere]">{shelf.title}</h1>
                {shelf.description ? <p className="mt-1 text-sm text-gg-muted">{shelf.description}</p> : null}
              </div>
              {/* "Sách chưa xếp kệ" không phải một kệ thật nên không có menu */}
              {shelf.id === UNSHELVED_ID ? null : (
                <ShelfActions
                  shelf={shelf}
                  variant="page"
                  onChange={(patch) => patchShelf(shelf.id, patch)}
                  onDeleted={() => {
                    removeShelf(shelf.id);
                    navigate(FEATURES.library.path, { replace: true });
                  }}
                />
              )}
            </header>
            <ShelfBooks shelfId={shelfId} books={shelf.books} />
          </>
        ) : null}
      </Motion.div>
    </div>
  );
}

function BookshelfView() {
  const { shelfId } = useParams();
  return <Shelf key={shelfId} shelfId={shelfId} />;
}

export default BookshelfView;
