import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BookOpen,
  Check,
  CircleHelp,
  Clock,
  Download,
  Info,
  Languages,
  Lock,
  Volume2,
} from "lucide-react";
import api, { getApiErrorMessage, getStoredUser } from "../../api/client";
import BackButton from "../../components/common/BackButton";
import ResourceActionDropdown from "../../components/common/ResourceActionDropdown";
import AuthorLink from "../../components/profile/AuthorLink";
import ExamActionCards from "../../components/exams/ExamActionCards";
import AnswerPanel from "../../components/exams/AnswerPanel";
import { isPracticeOnlyExam } from "../../utils/examAnswers";
import { downloadExamDocx } from "../../utils/exportExamDocx";
import { visibilityLabel } from "../../utils/examVisibility";
import {
  getFormat,
  groupExamQuestions,
  isOpenFormat,
  sanitizeHtml,
} from "../../utils/examFormats";
import { t } from "../../i18n";
import { gradeLabel, subjectLabel } from "../../domain/dataLabels";
import ThematicLoader from "../../components/common/ThematicLoader";
import StageBar from "../../components/roadmap/StageBar";

function QuestionPreview({ question, index, showAnswer, exam, instruction }) {
  const format = getFormat(question.type);
  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-bold text-purple-700">
        {t("Câu {number}", { number: index + 1 })}
        <span className="ml-2 text-xs font-semibold text-slate-400">
          {format.shortLabel}
        </span>
      </p>

      {question.audioUrl ? (
        <div className="mt-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-500 uppercase">
            <Volume2 className="h-3.5 w-3.5" />
            {t("Bài nghe")}
          </p>
          <audio controls src={question.audioUrl} className="w-full">
            {t("Trình duyệt không hỗ trợ audio.")}
          </audio>
        </div>
      ) : null}

      {question.passage ? (
        <div className="mt-3 rounded-xl border border-gray-100 bg-slate-50 p-4 text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
          {question.passage}
        </div>
      ) : null}

      {isOpenFormat(question.type) ? (
        <div
          className="exam-rich-text mt-3 text-base font-semibold text-gray-900"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(question.prompt) }}
        />
      ) : (
        <p className="mt-3 text-base font-semibold whitespace-pre-wrap text-gray-900">
          {question.prompt}
        </p>
      )}

      {question.meta?.starter ? (
        <p className="mt-2 text-sm text-slate-500">
          {t("Gợi ý:")}{" "}<span className="font-semibold text-slate-700">{question.meta.starter}</span>
        </p>
      ) : null}

      {question.options?.length ? (
        <ul className="mt-3 space-y-2">
          {question.options.map((opt) => {
            const isCorrect = showAnswer && opt.key === question.correctKey;
            return (
              <li
                key={opt.key}
                className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                  isCorrect
                    ? "border-green-300 bg-green-50 font-bold text-green-700 dark:border-green-500/40 dark:bg-green-500/10 dark:text-green-300"
                    : "border-transparent bg-gray-50 text-gray-700 dark:text-gg-text"
                }`}
              >
                <span>
                  <span className="mr-2 font-bold">{opt.key}.</span>
                  {opt.text}
                </span>
                {isCorrect ? <Check className="h-4 w-4 shrink-0" aria-label={t("Đáp án đúng")} /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {showAnswer ? (
        <AnswerPanel
          question={question}
          number={index + 1}
          exam={exam}
          instruction={instruction}
        />
      ) : null}
    </article>
  );
}

function ExamDetail() {
  const { id } = useParams();
  // Mở từ xấp bài hay cuộn bí kíp đang lao tới: trang hiện ra nối tiếp chuyển cảnh
  const arriveClass = useLocation().state?.fromZoom ? "gg-arrive" : "";
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("questions");
  const [exporting, setExporting] = useState(false);
  const me = getStoredUser();

  useEffect(() => {
    let cancelled = false;

    const fetchExam = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/exams/${id}`);
        if (!cancelled) {
          setExam(data.exam || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err));
          setExam(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchExam();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDownload = async () => {
    if (!exam || exporting) return;
    setExporting(true);
    try {
      await downloadExamDocx(exam);
      try {
        const { data } = await api.post(`/exams/${exam.id}/download`);
        setExam((prev) =>
          prev
            ? { ...prev, downloadCount: data.downloadCount ?? (prev.downloadCount || 0) + 1 }
            : prev
        );
      } catch {
        setExam((prev) =>
          prev ? { ...prev, downloadCount: (prev.downloadCount || 0) + 1 } : prev
        );
      }
      toast.success(t("Đã tải file Word của bí kíp."));
    } catch (err) {
      console.error(err);
      toast.error(t("Không thể xuất file Word. Vui lòng thử lại."));
    } finally {
      setExporting(false);
    }
  };

  // Luôn về trang Bí kíp luyện rồng: lùi lịch sử có thể quay lại form Tạo / Chỉnh sửa vừa lưu
  const goBack = () => navigate("/practice-tests");

  if (loading) {
    return (
      <div className="bg-gray-50 px-8 py-12">
        <ThematicLoader size="page" label={t("Đang tải bí kíp...")} />
      </div>
    );
  }

  if (error && !exam) {
    const isPrivate = /riêng tư/i.test(error);
    return (
      <div className="bg-gray-50 px-8 py-16">
        <div className="mx-auto mb-4 max-w-md">
          <BackButton onClick={goBack} />
        </div>
        <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Lock className="mx-auto h-8 w-8 text-slate-400" />
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">
            {isPrivate ? t("Bí kíp riêng tư") : t("Không xem được bí kíp")}
          </h1>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              to="/practice-tests"
              className="inline-flex rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-purple-700"
            >
              {t("Về trang Bí kíp luyện rồng")}
            </Link>
            {/* Đề riêng tư thường được thi bằng mã phòng: người đã thi vẫn xem được kết quả của mình */}
            {isPrivate ? (
              <Link to={`/exams/${id}/results`} className="gg-btn px-4 py-2.5 text-sm">
                {t("Xem kết quả thi của bạn")}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="bg-gray-50 px-8 py-12">
        <p className="text-center text-sm text-gray-500">{t("Không tìm thấy bí kíp.")}</p>
      </div>
    );
  }

  const questionCount = exam.questions?.length || 0;
  const isOwner =
    me?.id != null &&
    exam.userId != null &&
    Number(me.id) === Number(exam.userId);

  return (
    <div className={`${arriveClass} min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8`}>
      <div className="mx-auto max-w-5xl">
        <BackButton className="mb-4" onClick={goBack} />
        <StageBar className="mb-4" />
        <header className="mb-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere] text-gray-900 sm:text-3xl">
              {exam.title}
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                disabled={exporting}
                aria-label={t("Tải về file Word")}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-70 sm:px-4"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">{exporting ? t("Đang xuất...") : t("Tải về")}</span>
              </button>
              <ResourceActionDropdown
                type="exam"
                variant="page"
                resource={exam}
                isOwner={isOwner}
                onChange={(patch) => setExam((current) => (current ? { ...current, ...patch } : current))}
                onDeleted={() => navigate("/practice-tests")}
              />
            </div>
          </div>
          {/* Giống trang học phần: mô tả bên trái, tác giả bên phải ngay dưới nút "..." */}
          <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1 basis-64">
              <p className="max-w-3xl text-sm leading-relaxed text-slate-500 sm:text-base">
                {exam.description?.trim() ? exam.description : t("Chưa có mô tả")}
              </p>
              <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                {exam.subject ? (
                  <span className="inline-flex items-center gap-1">
                    <Languages className="h-3.5 w-3.5 text-purple-500" />
                    {subjectLabel(exam.subject)}
                  </span>
                ) : null}
                {gradeLabel(exam.grade) ? (
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-purple-500" />
                    {gradeLabel(exam.grade)}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-purple-500" />
                  {t("{durationMinutes} phút", { durationMinutes: exam.durationMinutes })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CircleHelp className="h-3.5 w-3.5 text-purple-500" />
                  {t("{questionCount} câu", { questionCount })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3.5 w-3.5 text-purple-500" />
                  {visibilityLabel(exam.visibility)}
                </span>
              </p>
            </div>
            <AuthorLink author={exam.user} className="ml-auto" />
          </div>
        </header>

        <ExamActionCards examId={exam.id} isOwner={isOwner} />

        <section>
          <div className="mb-4 flex gap-2 border-b border-gray-200">
            {[
              { id: "questions", label: t("Đề bài") },
              { id: "answers", label: t("Xem đáp án") },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`border-b-2 px-4 py-2.5 text-sm font-bold transition ${
                  tab === item.id
                    ? "border-purple-600 text-purple-700"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === "answers" && isPracticeOnlyExam(exam.questions) ? (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 dark:border-gg-border dark:bg-white/5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
              <p className="text-sm leading-relaxed text-slate-700">
                {t("Bí kíp này gồm các câu thực hành, không có đáp án trắc nghiệm cố định. Hãy tự làm bài, đối chiếu với tiêu chí chấm dưới mỗi câu, rồi bấm {action} để tham khảo.", {
                  action: <span className="font-bold">{t("Tạo đáp án mẫu với Siêu thú hộ mệnh")}</span>,
                })}
              </p>
            </div>
          ) : null}

          <div className="space-y-6">
            {groupExamQuestions(exam.questions).map((group) => (
              <div key={group.id} className="space-y-4">
                {(group.showSectionTitle ?? Boolean(group.sectionTitle)) ? (
                  <h3 className="text-lg font-extrabold text-gray-900">
                    {group.sectionTitle}
                  </h3>
                ) : null}
                {group.instruction && group.instruction !== group.passage ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-500">
                    {group.instruction}
                  </p>
                ) : null}
                {group.items.map(({ question, index }) => (
                  <QuestionPreview
                    key={question.id}
                    question={question}
                    index={index}
                    showAnswer={tab === "answers"}
                    exam={exam}
                    instruction={group.instruction}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ExamDetail;
