import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Search } from "lucide-react";
import { listTextbooks } from "../../api/curriculumApi";
import { featureErrorMessage } from "../../api/featureError";
import BookCatalogCard from "../../components/curriculum/BookCatalogCard";
import { ALL_GRADES, GRADE_FILTERS, filterBooks } from "../../domain/textbook";

/** /curriculum: chọn khối lớp, tìm theo tên và mở sách. Bộ lọc nằm trên đường dẫn. */
function CurriculumLibrary() {
  const [params, setParams] = useSearchParams();
  const grade = GRADE_FILTERS.includes(params.get("grade")) ? params.get("grade") : ALL_GRADES;
  const query = params.get("q") || "";
  const searchRef = useRef(null);
  const [books, setBooks] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listTextbooks()
      .then((list) => {
        if (!cancelled) setBooks(list);
      })
      .catch((err) => {
        if (!cancelled) setError(featureErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setError("");
    setAttempt((value) => value + 1);
  };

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

  const visible = filterBooks(books || [], { grade, query });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Giáo trình</h1>
            <p className="mt-1 text-sm text-gg-muted">Sách PDF kèm lời giải tương tác theo từng bài.</p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <span className="sr-only">Tìm theo tên sách</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gg-muted" />
            <input
              ref={searchRef}
              type="search"
              defaultValue={query}
              onChange={(event) => update("q", event.target.value)}
              placeholder="Tìm theo tên sách..."
              className="w-full border border-gg-border py-2.5 pr-3 pl-10 text-sm outline-none focus:border-gg-accent"
            />
          </label>
        </header>

        <div role="group" aria-label="Lọc theo khối lớp" className="mt-5 flex flex-wrap gap-1.5">
          {GRADE_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => update("grade", item)}
              aria-pressed={grade === item}
              className={`border px-3 py-1.5 text-sm font-semibold transition ${
                grade === item
                  ? "border-gg-accent bg-gg-accent text-[#121216]"
                  : "border-gg-border text-gg-muted hover:border-gg-accent hover:text-gg-text"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {error ? (
          <div className="mt-8 text-sm">
            <p role="alert" className="font-semibold text-rose-600">
              {error}
            </p>
            <button type="button" onClick={retry} className="gg-btn mt-3 px-3 py-1.5 text-sm">
              Thử lại
            </button>
          </div>
        ) : null}
        {!books && !error ? <p className="mt-8 text-sm text-gg-muted">Đang tải sách...</p> : null}

        {books && !visible.length ? (
          <div className="mt-8 border border-dashed border-gg-border px-6 py-14 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-gg-muted" />
            <p className="mt-3 font-bold">{books.length ? "Không tìm thấy sách phù hợp" : "Chưa có sách nào"}</p>
            <p className="mt-1 text-sm text-gg-muted">
              {books.length ? "Thử chọn khối lớp khác hoặc đổi từ khóa." : "Sách sẽ hiện ở đây sau khi được công bố."}
            </p>
          </div>
        ) : null}

        {visible.length ? (
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visible.map((book) => (
              <li key={book.id}>
                <BookCatalogCard book={book} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

export default CurriculumLibrary;
