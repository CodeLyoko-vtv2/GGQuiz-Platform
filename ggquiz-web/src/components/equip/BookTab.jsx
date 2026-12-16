import { useCallback, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { getLibrary, getRecentLibrary, getSavedLibrary, listTextbooks } from "../../api/curriculumApi";
import LibraryFilterDropdown from "../LibraryFilterDropdown";
import { BattleGear, BookOpen, Library } from "../icons";
import CatalogPanel from "./CatalogPanel";
import { MaterialRow } from "./MaterialList";
import { ALL_GRADES, activeGrade, gradeChoices, matchesGrade } from "../../domain/bookGrades";
import { gradeFilterOptions, gradeLabel } from "../../domain/dataLabels";
import { UNSHELVED_ID, libraryShelves } from "../../domain/bookshelf";
import { BOOK_FILTERS, SHELF_FILTERS } from "../../domain/listFilters";
import { bookSortOptions, shelfSortOptions } from "../../domain/listSort";
import { readPageRange } from "../../domain/pageRange";
import { bookSearchValues } from "../../domain/textbook";
import useRememberedChoice from "../../hooks/useRememberedChoice";
import { t } from "../../i18n";

const inputClass =
  "w-20 border border-gg-border bg-gg-input px-2 py-1.5 text-center text-sm text-gg-text outline-none focus:border-gg-accent";

const rangeText = (stage, book) =>
  stage.pageFrom ? t("Trang {from} → {to}", { from: stage.pageFrom, to: stage.pageTo ?? (book.totalPages || "…") }) : t("Cả cuốn sách");

/** Ô nhập phạm vi trang của một cuốn sách và các phạm vi đã trang bị. */
function RangeForm({ book, stages, onEquip, onUnequip, busy }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    const range = readPageRange(from, to, book.totalPages);
    setError(range.error);
    if (range.error) return;
    const stage = { itemType: "TEXTBOOK", refId: book.id, pageFrom: range.from, pageTo: range.to };
    if (await onEquip(stage)) {
      setFrom("");
      setTo("");
    }
  };

  const field = (value, onChange, label, placeholder) => (
    <label className="flex items-center gap-2 text-sm font-semibold text-gg-text">
      {label}
      <input
        inputMode="numeric"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        placeholder={placeholder}
        className={inputClass}
      />
    </label>
  );

  return (
    <form onSubmit={submit} className="border border-t-0 border-gg-border bg-gg-surface px-3 py-3">
      <div className="flex flex-wrap items-center gap-3">
        {field(from, setFrom, t("Từ trang"), "1")}
        {field(to, setTo, t("đến trang"), book.totalPages ? String(book.totalPages) : "")}
        <button type="submit" className="gg-btn-primary ml-auto px-4 py-2 text-sm" disabled={busy}>
          <BattleGear className="h-4 w-4" />
          {t("Trang bị")}
        </button>
      </div>
      <p className="mt-2 text-xs text-gg-muted">
        {t("Số trang tính theo tệp PDF (bìa trước là trang 1). Để trống cả hai ô là học cả cuốn.")}
      </p>
      {error ? (
        <p role="alert" className="mt-1 text-xs font-bold text-gg-danger-text">
          {error}
        </p>
      ) : null}
      {stages.length ? (
        <ul className="mt-2 flex flex-wrap gap-2">
          {stages.map((stage) => (
            <li key={stage.id} className="inline-flex items-center gap-1.5 border border-gg-accent/50 py-1 pr-1 pl-2 text-xs font-bold">
              {rangeText(stage, book)}
              <button
                type="button"
                className="p-0.5 hover:text-gg-danger-text"
                aria-label={t("Tháo khỏi hành trang")}
                disabled={busy}
                onClick={() => onUnequip(stage)}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

const shelfIdOf = (book) => String(book.bookshelfId ?? UNSHELVED_ID);

// Bước 1: kệ đã công bố, đã lưu hoặc mới mở (cùng nguồn với Hầm ngục cổ ngữ); sách cũ chưa có kệ nằm ở kệ ảo
const SHELF_SOURCES = {
  all: async () => libraryShelves(await getLibrary()),
  saved: async () => (await getSavedLibrary()).shelves.map((shelf) => ({ ...shelf, id: String(shelf.id) })),
  recent: async () => (await getRecentLibrary()).shelves.map((shelf) => ({ ...shelf, id: String(shelf.id) })),
};
const loadShelves = (filter) => SHELF_SOURCES[filter]();
const shelfSearchValues = (shelf) => [shelf.title, shelf.description];

// Bước 2: sách của kệ đã chọn theo ô "Hiển thị"
const BOOK_SOURCES = {
  all: listTextbooks,
  saved: async () => (await getSavedLibrary()).books,
  recent: async () => (await getRecentLibrary()).books,
};

function StepHeading({ children }) {
  return <p className="mb-2 text-sm font-bold [overflow-wrap:anywhere] text-gg-text">{children}</p>;
}

/** Bước 1: chọn một kệ sách. */
function ShelfStep({ items, onPick }) {
  return (
    <CatalogPanel
      id="books.shelves"
      filters={SHELF_FILTERS}
      sortOptions={shelfSortOptions}
      load={loadShelves}
      searchValues={shelfSearchValues}
      searchPlaceholder={t("Tìm theo tên kệ sách...")}
      emptyText={t("Chưa có kệ sách nào trong mục này.")}
      heading={<StepHeading>{t("Bước 1: chọn kệ sách")}</StepHeading>}
    >
      {(shelf) => {
        const books = new Set((shelf.books || []).map((book) => book.id));
        const equipped = items.filter((item) => item.itemType === "TEXTBOOK" && books.has(item.refId)).length;
        return (
          <MaterialRow
            key={shelf.id}
            icon={Library}
            title={shelf.title}
            subtitle={t("{count} sách", { count: shelf.bookCount || 0 })}
            equipped={equipped > 0}
            badge={equipped ? t("Đã trang bị {count}", { count: equipped }) : undefined}
          >
            <button type="button" className="gg-btn px-3 py-1.5 text-xs" onClick={() => onPick(shelf)}>
              {t("Chọn")}
            </button>
          </MaterialRow>
        );
      }}
    </CatalogPanel>
  );
}

/** Bước 2: chọn sách trong kệ và phạm vi trang cần học; cùng bộ lọc, cách xếp, tìm kiếm và khối lớp với thư viện. */
function BookStep({ shelf, items, onBack, onEquip, onUnequip, busy }) {
  const [openId, setOpenId] = useState(null);
  // Không có `allowed`: các khối lớp tự nhập chỉ biết sau khi tải sách, activeGrade bỏ lựa chọn không còn sách nào
  const [grade, setGrade] = useRememberedChoice("equip.books.grade", { fallback: ALL_GRADES });
  const choicesOf = (books) => gradeChoices(books.map((book) => book.grade));
  const loadBooks = useCallback(
    async (filter) => (await BOOK_SOURCES[filter]()).filter((book) => shelfIdOf(book) === shelf.id),
    [shelf.id]
  );

  return (
    <CatalogPanel
      id="books"
      filters={BOOK_FILTERS}
      sortOptions={bookSortOptions}
      load={loadBooks}
      refine={(books) => books.filter((book) => matchesGrade(book, activeGrade(grade, choicesOf(books))))}
      toolbarExtra={(books) => {
        const choices = choicesOf(books);
        return (
          <LibraryFilterDropdown
            value={activeGrade(grade, choices)}
            onChange={setGrade}
            options={gradeFilterOptions(choices)}
            prefix={t("Khối lớp:")}
          />
        );
      }}
      searchValues={bookSearchValues}
      searchPlaceholder={t("Tìm theo tên sách...")}
      emptyText={t("Kệ này chưa có sách nào trong mục này.")}
      heading={
        <>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold text-gg-muted hover:text-gg-text"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("Chọn kệ sách khác")}
          </button>
          <StepHeading>{t("Bước 2: chọn sách trong “{title}”", { title: shelf.title })}</StepHeading>
        </>
      }
    >
      {(book) => {
        const stages = items.filter((item) => item.itemType === "TEXTBOOK" && item.refId === book.id);
        const open = openId === book.id;
        return (
          <li key={book.id}>
            <ul>
              <MaterialRow
                icon={BookOpen}
                title={book.title}
                subtitle={[book.subject && t(book.subject), book.grade && gradeLabel(book.grade), book.totalPages ? t("{count} trang", { count: book.totalPages }) : ""]
                  .filter(Boolean)
                  .join(" · ")}
                equipped={stages.length > 0}
                badge={stages.length ? t("Đã trang bị {count}", { count: stages.length }) : undefined}
              >
                <button
                  type="button"
                  className="gg-btn px-3 py-1.5 text-xs"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : book.id)}
                >
                  {t("Chọn")}
                </button>
              </MaterialRow>
            </ul>
            {open ? <RangeForm book={book} stages={stages} onEquip={onEquip} onUnequip={onUnequip} busy={busy} /> : null}
          </li>
        );
      }}
    </CatalogPanel>
  );
}

/** Hai bước như "Trò chơi kỹ năng": chọn một kệ sách, rồi chọn sách trong kệ đó (và phạm vi trang). */
function BookTab(props) {
  const [shelf, setShelf] = useState(null);
  return shelf ? (
    <BookStep key={shelf.id} shelf={shelf} onBack={() => setShelf(null)} {...props} />
  ) : (
    <ShelfStep items={props.items} onPick={setShelf} />
  );
}

export default BookTab;
