import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BookOpen, CircleHelp, ClipboardCheck, ScrollText, Clock, Download, User } from "../../components/icons";
import api, { getApiErrorMessage, getStoredUser } from "../../api/client";
import { AuthorName } from "../../components/profile/UserIdentityBadge";
import LibraryFilterDropdown, { LIBRARY_FILTERS } from "../../components/LibraryFilterDropdown";
import JoinExamButton from "../../components/exams/JoinExamButton";
import QuickCreateMenu from "../../components/common/QuickCreateMenu";
import ResourceActionMenu from "../../components/common/ResourceActionMenu";
import StatBadge from "../../components/common/StatBadge";
import CardArt from "../../components/common/CardArt";
import HudDivider from "../../components/common/HudDivider";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";
import { gradeLabel } from "../../domain/dataLabels";
import ThematicLoader from "../../components/common/ThematicLoader";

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
  const myId = getStoredUser()?.id;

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
  const visibleExams = filter === "saved" ? exams.filter((item) => item.isSaved) : exams;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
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
            <JoinExamButton className="px-4" />
            <QuickCreateMenu
              tool="exam"
              className="flex flex-col"
              buttonClassName="gg-btn-primary h-full px-5 py-3 text-sm"
            />
          </div>
        </header>

        <HudDivider className="mt-6" />
        <div className="mt-4">
          <LibraryFilterDropdown value={filter} onChange={setFilter} options={EXAM_FILTERS} />
        </div>

        <div className="mt-6">
          {loading ? (
            <ThematicLoader label={t("Đang tải bí kíp...")} />
          ) : error ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </p>
          ) : visibleExams.length === 0 ? (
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visibleExams.map((exam, index) => {
                // Đề đã dự thi nhưng chủ đề không cho xem nữa: chỉ còn trang kết quả của mình
                const resultsOnly = filter === "taken" && exam.canView === false;
                return (
                <div key={exam.id} className="relative flex">
                <div className="gg-agent group relative flex min-w-0 flex-1 cursor-pointer flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-purple-200 hover:shadow-md">
                  <CardArt index={index} kind="EXAM" icon={ScrollText} />
                  <Link to={resultsOnly ? `/exams/${exam.id}/results` : `/exams/${exam.id}`} aria-label={exam.title} className="absolute inset-0" />
                  <h2 className="pr-10 text-lg font-bold leading-snug [overflow-wrap:anywhere] text-slate-900 group-hover:text-purple-800">
                    {exam.title}
                  </h2>
                  {exam.description ? (
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">
                      {exam.description}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm italic text-slate-400">
                      {t("Chưa có mô tả")}
                    </p>
                  )}

                  <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-purple-500" />
                      {gradeLabel(exam.grade)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-purple-500" />
                      {t("{durationMinutes} phút", { durationMinutes: exam.durationMinutes })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CircleHelp className="h-3.5 w-3.5 text-purple-500" />
                      {exam.questionCount || 0}{" "}{t("câu")}
                    </span>
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-slate-500">
                    <StatBadge icon={ClipboardCheck} value={exam.myPracticeCount} label={t("lượt thi thử của bạn")} />
                    <StatBadge icon={Download} value={exam.downloadCount} label={t("lượt tải")} />
                    <StatBadge icon={Bookmark} value={exam.saveCount} label={t("lượt lưu")} active={exam.isSaved} />
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-3">
                    <p className="inline-flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
                      <User className="h-3.5 w-3.5 shrink-0" />
                      <AuthorName user={exam.user} className="truncate" />
                    </p>
                    <span className="shrink-0 text-sm font-semibold text-purple-600 transition group-hover:text-purple-700">
                      {resultsOnly ? t("Xem kết quả") : t("Xem chi tiết")} ➔
                    </span>
                  </div>
                </div>
                {resultsOnly ? null : (
                  <div className="gg-agent-menu absolute top-3 right-3">
                    <ResourceActionMenu
                      type="exam"
                      resource={exam}
                      isOwner={Boolean(myId) && Number(myId) === exam.userId}
                      onChange={(patch) => patchExam(exam.id, patch)}
                      onDeleted={() => removeExam(exam.id)}
                    />
                  </div>
                )}
                </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExamList;
