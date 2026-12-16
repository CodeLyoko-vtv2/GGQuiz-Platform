import { useCallback, useEffect, useMemo, useRef } from "react";
import { paginateGroups } from "../domain/examPages";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Phòng thi chia trang theo "Phần thi". Câu đang xem (`currentIndex`) quyết định trang đang mở, nên bảng
 * "Danh sách câu hỏi", "< Câu trước" / "Câu tiếp theo >" và thanh chuyển phần luôn khớp nhau:
 * chọn một câu ở phần khác là lật sang phần đó rồi cuộn tới đúng câu.
 *
 * @param {object} params
 * @param {Array} params.groups        groupExamQuestions(questions)
 * @param {number} params.questionCount
 * @param {number} params.currentIndex
 * @param {(index: number) => void} params.setCurrentIndex
 * @param {{ current: Record<number, HTMLElement> }} params.questionRefs  phần tử của từng câu (TakeQuestionBlock)
 */
export default function useExamSectionPagination({ groups, questionCount, currentIndex, setCurrentIndex, questionRefs }) {
  const { pages, pageOf } = useMemo(() => paginateGroups(groups), [groups]);
  const pageIndex = pageOf[currentIndex] ?? 0;
  const page = pages[pageIndex] || null;
  // Đầu trang của phần đang mở (thanh chuyển phần): lật phần thì cuộn về đây để thấy tiêu đề và đoạn văn
  const pageTopRef = useRef(null);
  const previousRef = useRef({ index: currentIndex, page: pageIndex });

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { index: currentIndex, page: pageIndex };
    if (previous.index === currentIndex) return;
    const behavior = prefersReducedMotion() ? "auto" : "smooth";
    // Sang phần mới ở câu đầu tiên: về đầu phần. Còn lại (chọn câu giữa phần, đi trong cùng phần): tới đúng câu.
    const toPageTop = previous.page !== pageIndex && page?.indexes[0] === currentIndex;
    const target = toPageTop ? pageTopRef.current : questionRefs.current[currentIndex];
    target?.scrollIntoView({ behavior, block: "start" });
  }, [currentIndex, pageIndex, page, questionRefs]);

  const goToQuestion = useCallback(
    (index) => {
      if (index < 0 || index >= questionCount) return;
      // Đã đang ở câu này thì state không đổi nên effect không chạy: cuộn thẳng tới câu
      if (index === currentIndex) {
        questionRefs.current[index]?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        return;
      }
      setCurrentIndex(index);
    },
    [questionCount, setCurrentIndex, currentIndex, questionRefs]
  );

  const goToPage = useCallback(
    (index) => {
      const first = pages[index]?.indexes[0];
      if (first !== undefined) setCurrentIndex(first);
    },
    [pages, setCurrentIndex]
  );

  return {
    pages,
    page,
    pageIndex,
    pageCount: pages.length,
    pageTopRef,
    goToQuestion,
    goToPage,
    hasPrev: currentIndex > 0,
    hasNext: currentIndex < questionCount - 1,
  };
}
