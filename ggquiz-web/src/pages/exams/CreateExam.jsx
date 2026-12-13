import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Lock, Plus } from "lucide-react";
import api, { getApiErrorMessage } from "../../api/client";
import GradeField from "../../components/exams/GradeField";
import { joinGrade } from "../../utils/examGrades";
import DraftDialog from "../../components/drafts/DraftDialog";
import DraftNotice from "../../components/drafts/DraftNotice";
import useFormDraft from "../../hooks/useFormDraft";
import QuestionEditorCard from "../../components/exams/QuestionEditorCard";
import ExamPrivacyModal from "../../components/exams/ExamPrivacyModal";
import { visibilityLabel } from "../../utils/examVisibility";
import {
  createEmptySection,
  getFormat,
  isChoiceFormat,
  sectionTasks,
  stripHtml,
} from "../../utils/examFormats";
import { expandSection } from "../../utils/parseSmartExam";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function CreateExam() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [gradeOption, setGradeOption] = useState("Lớp 10");
  const [customGrade, setCustomGrade] = useState("");
  const [sections, setSections] = useState([createEmptySection()]);
  const [loading, setLoading] = useState(false);
  const [visibility, setVisibility] = useState(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [draftDialogOpen, setDraftDialogOpen] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);

  const draft = useFormDraft("exam", (data) => {
    setTitle(data.title || "");
    setDescription(data.description || "");
    setDurationMinutes(data.durationMinutes ?? 45);
    setGradeOption(data.gradeOption || "Lớp 10");
    setCustomGrade(data.customGrade || "");
    setVisibility(data.visibility || null);
    if (data.sections?.length) setSections(data.sections);
  });

  const hasContent =
    Boolean(title.trim() || description.trim() || customGrade.trim()) ||
    sections.some(
      (section) =>
        section.sectionTitle?.trim() ||
        sectionTasks(section).some(
          (task) => task.instruction?.trim() || task.body?.trim() || task.audioUrl
        )
    );

  const goBack = () => {
    // idx = 0 nghĩa là mở thẳng trang này, không có trang trước trong ứng dụng
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/practice-tests");
    }
  };

  const handleBack = () => {
    if (hasContent) {
      setDraftDialogOpen(true);
      return;
    }
    // Người dùng đã xóa hết nội dung vừa khôi phục: bản nháp cũ không còn ý nghĩa
    if (draft.restored) draft.clear().catch(() => {});
    goBack();
  };

  const discardDraft = async () => {
    try {
      await draft.clear();
      goBack();
    } catch {
      toast.error(t("Không xóa được bản nháp. Hãy thử lại."));
    }
  };

  const saveDraft = async () => {
    setDraftBusy(true);
    try {
      await draft.save({
        title,
        description,
        durationMinutes,
        gradeOption,
        customGrade,
        visibility,
        sections,
      });
      toast.success(t("Đã lưu bản nháp."));
      goBack();
    } catch (err) {
      console.error(err);
      toast.error(t("Không lưu được bản nháp trong trình duyệt. Nội dung vẫn còn trên trang."));
      setDraftBusy(false);
    }
  };

  const resetForm = async () => {
    try {
      await draft.clear();
    } catch {
      toast.error(t("Không xóa được bản nháp. Hãy thử lại."));
      return;
    }
    setTitle("");
    setDescription("");
    setDurationMinutes(45);
    setGradeOption("Lớp 10");
    setCustomGrade("");
    setVisibility(null);
    setSections([createEmptySection()]);
  };

  const updateSection = (index, next) => {
    setSections((prev) => prev.map((item, i) => (i === index ? next : item)));
  };

  const handleAudioFile = async (sectionIndex, taskIndex, file) => {
    if (!file) {
      setSections((prev) =>
        prev.map((section, i) => {
          if (i !== sectionIndex) return section;
          const tasks = sectionTasks(section);
          return {
            ...section,
            tasks: tasks.map((task, j) =>
              j === taskIndex ? { ...task, audioUrl: null } : task
            ),
          };
        })
      );
      return;
    }
    if (!file.type.startsWith("audio/")) {
      toast.error(t("Vui lòng chọn file âm thanh."));
      return;
    }
    try {
      const url = await readFileAsDataUrl(file);
      setSections((prev) =>
        prev.map((section, i) => {
          if (i !== sectionIndex) return section;
          const tasks = sectionTasks(section);
          return {
            ...section,
            tasks: tasks.map((task, j) =>
              j === taskIndex ? { ...task, audioUrl: url } : task
            ),
          };
        })
      );
    } catch {
      toast.error(t("Không thể đọc file âm thanh. Hãy thử lại."));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!title.trim()) {
      toast.error(t("Vui lòng nhập tên bí kíp."));
      return;
    }
    if (!visibility) {
      toast.error(t("Hãy chọn quyền riêng tư trước khi tạo bí kíp."));
      setPrivacyOpen(true);
      return;
    }

    const grade = joinGrade(gradeOption, customGrade);
    if (!grade) {
      toast.error(t("Vui lòng nhập khối / lớp."));
      return;
    }

    const questions = [];
    for (const [index, section] of sections.entries()) {
      if (!section.sectionTitle?.trim()) {
        toast.error(t("Phần {value}: vui lòng nhập tên phần thi.", { value: index + 1 }));
        return;
      }

      const tasks = sectionTasks(section);
      for (const [taskIndex, task] of tasks.entries()) {
        if (!String(task.body || "").trim()) {
          toast.error(
            t("Phần {value}, đề bài {value2}: chưa có nội dung bộ câu hỏi.", { value: index + 1, value2: taskIndex + 1 })
          );
          return;
        }
      }

      const expanded = expandSection(section);
      if (expanded.length === 0) {
        toast.error(
          t("Phần {value}: chưa nhận diện được câu hỏi. Hãy dùng Câu 1:", { value: index + 1 })
        );
        return;
      }
      for (const [qIndex, question] of expanded.entries()) {
        if (!stripHtml(question.prompt)) {
          toast.error(t("Phần {value}, câu {value2}: thiếu đề bài.", { value: index + 1, value2: qIndex + 1 }));
          return;
        }
        const format = getFormat(question.type);
        if (isChoiceFormat(question.type) && format.hasOptions === 4) {
          if (question.options.length !== 4 || question.options.some((opt) => !opt.text)) {
            toast.error(t("Phần {value}, câu {value2}: cần đủ đáp án A–D.", { value: index + 1, value2: qIndex + 1 }));
            return;
          }
        }
      }
      questions.push(...expanded);
    }

    setLoading(true);
    try {
      const { data } = await api.post("/exams", {
        title: title.trim(),
        description: description.trim(),
        grade,
        durationMinutes: Number(durationMinutes) || 45,
        visibility,
        questions,
      });
      toast.success(t("Đã tạo bí kíp!"));
      await draft.clear().catch(() => toast.error(t("Bí kíp đã tạo nhưng chưa xóa được bản nháp cũ.")));
      navigate(`/exams/${data.exam.id}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!draft.ready) {
    return <ThematicLoader size="page" label={t("Đang tải...")} />;
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl">
        <button
          type="button"
          onClick={handleBack}
          className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("Quay lại")}
        </button>

        {draft.restored ? <DraftNotice onClear={resetForm} /> : null}

        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">{t("Tạo bí kíp")}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {t("Mỗi phần thi chứa nhiều đề bài. Mỗi đề bài chọn dạng riêng rồi dán bộ câu hỏi.")}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Lock className="h-4 w-4" />
              {visibility ? visibilityLabel(visibility) : t("Quyền riêng tư")}
            </button>
            <button
              type="submit"
              disabled={loading || !visibility}
              title={!visibility ? t("Hãy chọn quyền riêng tư trước khi tạo bí kíp##hint") : undefined}
              className="rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? t("Đang tạo...") : t("Tạo bí kíp")}
            </button>
          </div>
        </div>

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-gray-400 uppercase">
            {t("Thông tin chung")}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                {t("Tên bí kíp")}
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("VD: Bí kíp giữa kỳ Tiếng Anh lớp 10")}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
                required
              />
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                {t("Mô tả bí kíp")}
              </span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder={t("Ghi chú ngắn về nội dung, đối tượng hoặc mục tiêu của bí kíp...")}
                className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
              />
            </label>
            <label>
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">
                {t("Thời gian làm bài (phút)")}
              </span>
              <input
                type="number"
                min={5}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
              />
            </label>
            <GradeField
              option={gradeOption}
              custom={customGrade}
              onOptionChange={setGradeOption}
              onCustomChange={setCustomGrade}
            />
          </div>
        </section>

        <section className="space-y-4">
          {sections.map((section, index) => (
            <QuestionEditorCard
              key={section.id}
              section={section}
              index={index}
              total={sections.length}
              onChange={(next) => updateSection(index, next)}
              onAudioFile={(taskIndex, file) => handleAudioFile(index, taskIndex, file)}
              onRemove={() =>
                setSections((prev) =>
                  prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)
                )
              }
            />
          ))}
        </section>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={() => setSections((prev) => [...prev, createEmptySection()])}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-purple-300 bg-white px-5 py-3 text-sm font-bold text-purple-700 transition hover:border-purple-500 hover:bg-purple-50"
          >
            <Plus className="h-4 w-4" />
            {t("Thêm phần mới")}
          </button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Lock className="h-4 w-4" />
              {visibility ? visibilityLabel(visibility) : t("Quyền riêng tư")}
            </button>
            <button
              type="submit"
              disabled={loading || !visibility}
              title={!visibility ? t("Hãy chọn quyền riêng tư trước khi tạo bí kíp##hint") : undefined}
              className="rounded-xl bg-purple-600 px-8 py-3 text-sm font-bold text-white shadow-md transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? t("Đang tạo...") : t("Tạo bí kíp")}
            </button>
          </div>
        </div>
        {!visibility ? (
          <p className="mt-3 text-right text-xs font-semibold text-amber-600">
            {t("Chọn quyền riêng tư trước khi tạo bí kíp. Hệ thống không tự gán Công khai hay Riêng tư.")}
          </p>
        ) : null}
      </form>
      <ExamPrivacyModal
        open={privacyOpen}
        value={visibility}
        onClose={() => setPrivacyOpen(false)}
        onConfirm={setVisibility}
        shareUrl=""
      />
      <DraftDialog
        open={draftDialogOpen}
        subject={t("bí kíp")}
        busy={draftBusy}
        onClose={() => setDraftDialogOpen(false)}
        onDiscard={discardDraft}
        onSave={saveDraft}
      />
    </div>
  );
}

export default CreateExam;
