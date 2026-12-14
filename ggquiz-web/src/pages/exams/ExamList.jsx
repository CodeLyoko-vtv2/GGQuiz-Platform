import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScrollText } from "../../components/icons";
import api, { getApiErrorMessage, getStoredUser } from "../../api/client";
import DragonScroll from "../../components/exams/scroll/DragonScroll";
import LibraryFilterDropdown, { LIBRARY_FILTERS } from "../../components/LibraryFilterDropdown";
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
import { authorFields, matcher } from "../../domain/textSearch";
import { gradeLabel } from "../../domain/dataLabels";

// Hai bộ lọc cuối chỉ có ở trang Đề thi, các thư viện khác không dùng
const EXAM_FILTERS = [
  ...LIBRARY_FILTERS,
  { key: "taken", get label() { return t("Đã thi thật"); } },
  { key: "hosted", get label() { return t("Đã tổ chức thi"); } },
];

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
  get recent() {
    return [t("Chưa có lịch sử xem gần đây"),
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

function ExamList() {
  const [filter, setFilter] = useState("all");
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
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
        const { data } = await api.get("/exams", { params: { filter } });
        if (!cancelled) setExams(data.exams || []);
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
  const visibleExams = filtered.filter((exam) =>
    matches(exam.title, exam.description, exam.grade, gradeLabel(exam.grade), ...authorFields(exam.user))
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {FEATURES.scrolls.label}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {t("Thử sức với đủ loại bí kíp, tự đánh giá năng lực và chuẩn bị kỹ lưỡng — sẵn sàng chinh phục mọi kỳ thi phía trước.")}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-stretch gap-2">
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
          </div>
        </header>

        <HudDivider className="mt-6" />
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <LibraryFilterDropdown value={filter} onChange={setFilter} options={EXAM_FILTERS} />
          <LocalSearch onSearch={setQuery} placeholder={t("Tìm theo tên, khối lớp, mô tả, tác giả...")} />
        </div>

        <div className="mt-6" data-tour="scroll-list">
          {loading ? (
            <ThematicLoader label={t("Đang tải bí kíp...")} />
          ) : error ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </p>
          ) : visibleExams.length === 0 && filtered.length > 0 ? (
            <NoMatch query={query} />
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
                // Đề đã dự thi nhưng chủ đề không cho xem nữa: chỉ còn trang kết quả của mình
                const resultsOnly = filter === "taken" && exam.canView === false;
                return (
                  <DragonScroll
                    key={exam.id}
                    tourId={index === 0 ? "scroll-first" : undefined}
                    exam={exam}
                    index={index}
                    resultsOnly={resultsOnly}
                    opening={opening}
                    onOpen={openExam}
                    renderMenu={
                      resultsOnly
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
