/** Đối chiếu trang PDF đang mở với các tiểu mục đã có lời giải. */

/**
 * Các trang đang mở khi đứng ở `page`. Sách mở đôi thì bìa trước và bìa sau (trang cuối) đứng riêng,
 * ở giữa là từng cặp (2, 3), (4, 5)...; số trang lẻ thì trang áp chót đứng cạnh tờ lót.
 */
export function openPages(page, { spread, numPages }) {
  if (!spread || page <= 1 || !numPages || page >= numPages) return [page];
  const left = page % 2 === 0 ? page : page - 1;
  return left + 1 < numPages ? [left, left + 1] : [left];
}

/** [trang đầu, trang cuối] của tiểu mục; để trống trang cuối là mục nằm gọn trong một trang. */
export function lessonPageRange(lesson) {
  return [lesson.pdfPage, Math.max(lesson.pdfPage, lesson.pdfEndPage ?? lesson.pdfPage)];
}

const exerciseTotal = (lesson) => lesson.exercises?.length ?? lesson.exerciseCount ?? 0;

/**
 * Tiểu mục đã có ít nhất một bài tập và phủ một trong các trang đang mở, theo thứ tự mục lục.
 * Trang không thuộc khoảng nào thì không có lời giải để mở.
 */
export function solvedLessonsOnPages(lessons, pages) {
  return lessons.filter((lesson) => {
    if (!exerciseTotal(lesson)) return false;
    const [start, end] = lessonPageRange(lesson);
    return pages.some((page) => page >= start && page <= end);
  });
}
