import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScrollText } from "../../components/icons";
import { getApiErrorMessage, getStoredUser } from "../../api/client";
import DragonScroll from "../../components/exams/scroll/DragonScroll";
import LibraryFilterDropdown from "../../components/LibraryFilterDropdown";
import { EXAM_FILTERS, filterKeys } from "../../domain/listFilters";
import { listExams } from "../../api/listApi";
import JoinExamButton from "../../components/exams/JoinExamButton";
import QuickCreateMenu from "../../components/common/QuickCreateMenu";
import ResourceActionDropdown from "../../components/common/ResourceActionDropdown";
import HudDivider from "../../components/common/HudDivider";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import useZoomOpen from "../../hooks/useZoomOpen";
import { playUiSound } from "../../utils/uiSound";
import ThematicLoader from "../../components/common/ThematicLoader";
import TourButton from "../../components/tour/TourButton";
import useAutoTour from "../../components/tour/useAutoTour";
import LocalSearch from "../../components/common/LocalSearch";
import NoMatch from "../../components/common/NoMatch";
import ListToolbar from "../../components/common/ListToolbar";
import SortDropdown from "../../components/common/SortDropdown";
import { activeSort, examSortOptions, sortItems } from "../../domain/listSort";
import { authorFields, matcher } from "../../domain/textSearch";
import useRememberedChoice from "../../hooks/useRememberedChoice";
import { gradeLabel, subjectFilterOptions, subjectLabel } from "../../domain/dataLabels";
import { ALL_SUBJECTS, activeSubject, matchesSubject, subjectChoices } from "../../domain/examMeta";
import useRecentRank from "../../hooks/useRecentRank";
import PageHeader from "../../components/common/PageHeader";

const FILTER_KEYS = filterKeys(EXAM_FILTERS);

// [tiêu đề, gợi ý] khi bộ lọc không có đề nào
const EMPTY_TEXT = {
  get all() {
    return [t("Chưa có bí kíp nào"),
    t("Tạo bí kíp đầu tiên để bắt đầu luyện tập.")];
  },
  get created() {
    return [t("Bạn chưa tạo bí kíp nào"),
    t("Tạo bí kíp đầu tiên để bắt đầu luyện tập.")];
  },
  get saved() {
    return [t("Bạn chưa lưu bí kíp nào"),
    t("Duyệt mục Tất cả và lưu hoặc mở bí kíp bạn quan tâm.")];
  },
  get taken() {
    return [t("Bạn chưa dự thi thật bí kíp nào"),
    t("Bấm Vào phòng thi rồi nhập mã phòng giám thị đưa.")];
  },
  get hosted() {
    return [t("Bạn chưa tổ chức phòng thi nào"),
    t("Mở một bí kíp bạn đã tạo rồi bấm Tổ chức thi.")];
  },
};

const loadRecentExams = () => listExams("recent");

function ExamList() {
  const [filter, setFilter] = useRememberedChoice("exams.filter", { fallback: "all", allowed: FILTER_KEYS });
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useRememberedChoice("exams.sort");
  // Không có `allowed`: môn tự nhập chỉ biết sau khi tải danh sách; activeSubject bỏ lựa chọn không còn bí kíp nào
  const [subject, setSubject] = useRememberedChoice("exams.subject", { fallback: ALL_SUBJECTS });
  const myId = getStoredUser()?.id;
  const navigate = useNavigate();
  const { opening, open: zoomOpen } = useZoomOpen({ duration: 440, maxScale: 1.8 });

  useAutoTour("scrolls", !loading);

  const openExam = (exam, element, path) => {
    if (opening) return;
    playUiSound("dive");
    zoomOpen(exam.id, element, () => navigate(path, { state: { fromZoom: true } }));
  };

  useEffect(() => {
    let cancelled = false;

    const fetchExams = async () => {
      setLoading(true);
      setError("");
      try {
        const list = await listExams(filter);
        if (!cancelled) setExams(list);
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err));
          setExams([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchExams();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const patchExam = (examId, patch) =>
    setExams((list) => list.map((item) => (item.id === examId ? { ...item, ...patch } : item)));
  const removeExam = (examId) => setExams((list) => list.filter((item) => item.id !== examId));

  // Ở bộ lọc "Đã lưu", thẻ vừa bỏ lưu được ẩn đi; lưu lỗi thì tự hiện lại
  const filtered = filter === "saved" ? exams.filter((item) => item.isSaved) : exams;
  const matches = matcher(query);
  const subjects = subjectChoices(filtered.map((exam) => exam.subject));
  const subjectKey = activeSubject(subject, subjects);
  const sortOptions = examSortOptions(filter);
  const sortKey = activeSort(sortOptions, sort);
  const rank = useRecentRank(loadRecentExams, sortKey === "recent");
  // Chưa biết thứ tự đã mở thì chưa vẽ lưới, tránh cuộn giấy nhảy chỗ ngay sau đó
  const ordering = loading || (sortKey === "recent" && !rank);
  const visibleExams = sortItems(
    filtered.filter(
      (exam) =>
        matchesSubject(exam, subjectKey) &&
        matches(exam.title, exam.description, exam.grade, gradeLabel(exam.grade), subjectLabel(exam.subject), ...authorFields(exam.user))
    ),
    sortKey,
    { rank }
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <PageHeader
          title={FEATURES.scrolls.label}
          description={t("Mở những cuộn bí kíp từ cộng đồng hoặc tự tay biên soạn thử thách của riêng bạn, để mỗi lần luyện là thêm một bước tới đỉnh cao làm chủ loài rồng.")}
        >
          <TourButton id="scrolls" />
          <div className="flex" data-tour="scroll-join">
            <JoinExamButton className="px-4" />
          </div>
          <div className="flex" data-tour="scroll-create">
            <QuickCreateMenu
              tool="exam"
              className="flex flex-col"
              buttonClassName="gg-btn-primary h-full px-5 py-3 text-sm"
            />
          </div>
        </PageHeader>

        <HudDivider className="mt-6" />
        <ListToolbar
          className="mt-4"
          search={<LocalSearch onSearch={setQuery} placeholder={t("Tìm theo tên, khối lớp, mô tả, tác giả...")} />}
        >
          <LibraryFilterDropdown value={filter} onChange={setFilter} options={EXAM_FILTERS} />
          <LibraryFilterDropdown
            value={subjectKey}
            onChange={setSubject}
            options={subjectFilterOptions(subjects)}
            prefix={t("Môn học:")}
          />
          <SortDropdown value={sortKey} onChange={setSort} options={sortOptions} />
        </ListToolbar>

        <div className="mt-6" data-tour="scroll-list">
          {ordering && !error ? (
            <ThematicLoader label={t("Đang tải bí kíp...")} />
          ) : error ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </p>
          ) : visibleExams.length === 0 && filtered.length > 0 ? (
            <NoMatch
              query={query}
              message={query.trim() ? undefined : t("Chưa có bí kíp nào thuộc môn học này trong mục đang xem.")}
            />
          ) : filtered.length === 0 ? (
            <div className="gg-empty px-6 py-16 text-center">
              <ScrollText className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-base font-semibold text-slate-800">{EMPTY_TEXT[filter][0]}</p>
              <p className="mt-1 text-sm text-slate-500">{EMPTY_TEXT[filter][1]}</p>
              {(filter === "created" || filter === "all") && (
                <QuickCreateMenu
                  tool="exam"
                  className="mt-5 inline-block"
                  buttonClassName="gg-btn-primary px-4 py-2.5 text-sm"
                />
              )}
            </div>
          ) : (
            /* Chừa chỗ phía dưới cho cuộn ở hàng cuối trải ra */
            <ul className="grid grid-cols-1 gap-x-8 gap-y-6 pb-44 md:grid-cols-2 lg:grid-cols-3">
              {visibleExams.map((exam, index) => {
                // Đề đã dự thi nhưng chủ đề không cho xem nữa: không có menu "⋯" (trang chi tiết dẫn tới kết quả)
                const restricted = exam.canView === false;
                return (
                  <DragonScroll
                    key={exam.id}
                    tourId={index === 0 ? "scroll-first" : undefined}
                    exam={exam}
                    index={index}
                    opening={opening}
                    onOpen={openExam}
                    renderMenu={
                      restricted
                        ? null
                        : (onOpenChange) => (
                            <ResourceActionDropdown
                              type="exam"
                              resource={exam}
                              isOwner={Boolean(myId) && Number(myId) === exam.userId}
                              onChange={(patch) => patchExam(exam.id, patch)}
                              onDeleted={() => removeExam(exam.id)}
                              onOpenChange={onOpenChange}
                            />
                          )
                    }
                  />
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExamList;
