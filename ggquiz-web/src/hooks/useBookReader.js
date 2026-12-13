import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getTextbook } from "../api/curriculumApi";
import { featureErrorMessage } from "../api/featureError";
import { clampPage, flattenLessons, lessonAtPage, unitAtPage } from "../domain/textbook";

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;

/**
 * Trạng thái của trình đọc sách. Vị trí (Unit, tiểu mục, trang, chế độ) nằm trên đường dẫn
 * nên tải lại trang hay gửi liên kết vẫn mở đúng chỗ.
 */
export default function useBookReader() {
  const { id: bookId, unitId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [loaded, setLoaded] = useState({ bookId: null, book: null, error: "" });
  const [pdfPages, setPdfPages] = useState({ url: "", count: 0 });
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let cancelled = false;
    getTextbook(bookId)
      .then((book) => {
        if (!cancelled) setLoaded({ bookId, book, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setLoaded({ bookId, book: null, error: featureErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [bookId]);

  const book = loaded.bookId === bookId ? loaded.book : null;
  const units = useMemo(() => book?.units || [], [book]);
  const lessons = useMemo(() => flattenLessons(units), [units]);
  // Số trang thật của tệp PDF quan trọng hơn số trang người biên soạn khai
  const numPages = book && pdfPages.url === book.pdfUrl ? pdfPages.count : book?.totalPages || 0;

  const routeUnit = units.find((item) => item.id === Number(unitId)) || null;
  const requested = lessons.find((item) => item.id === Number(params.get("lesson"))) || null;
  const page = clampPage(
    params.get("page") || requested?.pdfPage || routeUnit?.startPage || 1,
    pdfPages.url === book?.pdfUrl ? pdfPages.count : 0
  );
  const mode = params.get("mode") === "solution" ? "solution" : "pdf";
  // Tiểu mục ứng với chỗ đang xem; ở chế độ lời giải thì luôn phải chọn được một mục
  const pageLesson = requested || lessonAtPage(units, page);
  const lesson =
    mode === "solution"
      ? pageLesson ||
        (routeUnit?.lessons[0] && { ...routeUnit.lessons[0], unit: routeUnit }) ||
        lessons.find((item) => item.exerciseCount) ||
        lessons[0] ||
        null
      : pageLesson;
  const unit = lesson?.unit || unitAtPage(units, page) || routeUnit;

  // Đang học một chặng của hành trang thì giữ đường quay lại khi lật trang
  const backpack = params.get("backpack");
  const stage = params.get("stage");

  const go = useCallback(
    (next) => {
      const search = new URLSearchParams(backpack && stage ? { backpack, stage } : {});
      if (next.mode === "solution") search.set("mode", "solution");
      if (next.lessonId) search.set("lesson", next.lessonId);
      if (next.page) search.set("page", next.page);
      const path = next.unitId ? `/curriculum/${bookId}/unit/${next.unitId}` : `/curriculum/${bookId}/read`;
      // replace: nút Quay lại của trình duyệt về mục lục thay vì lật ngược từng trang
      navigate(`${path}?${search}`, { replace: true });
    },
    [bookId, navigate, backpack, stage]
  );

  const setPage = (value) => {
    const next = clampPage(value, numPages);
    go({ page: next, mode, unitId: unitAtPage(units, next)?.id });
  };

  // `atPage`: mở lời giải từ trang đang đọc thì giữ nguyên trang, không nhảy về đầu mục
  const openLesson = (target, nextMode = mode, atPage = target.pdfPage) => {
    go({ page: atPage, lessonId: target.id, mode: nextMode, unitId: target.unit.id });
  };

  const setMode = (nextMode) => {
    const target =
      nextMode === "solution"
        ? pageLesson || routeUnit?.lessons[0] || lessons.find((item) => item.exerciseCount) || lessons[0]
        : lesson;
    go({ page, lessonId: target?.id, mode: nextMode, unitId: target?.unit?.id ?? unit?.id });
  };

  const registerPdf = useCallback(
    (count) => setPdfPages({ url: book?.pdfUrl || "", count }),
    [book?.pdfUrl]
  );

  return {
    book,
    error: loaded.bookId === bookId ? loaded.error : "",
    units,
    lessons,
    unit,
    lesson,
    page,
    numPages,
    mode,
    zoom,
    setPage,
    setMode,
    openLesson,
    setZoom: (value) => setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value))),
    registerPdf,
  };
}
