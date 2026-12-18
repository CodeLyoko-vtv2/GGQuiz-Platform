import { useState } from "react";
import toast from "react-hot-toast";
import { Lock, Plus } from "lucide-react";
import BackButton from "../../common/BackButton";
import QuestionEditorCard from "../QuestionEditorCard";
import ExamPrivacyModal from "../ExamPrivacyModal";
import { DurationField, GradeField, SubjectField } from "../meta/ExamMetaFields";
import { visibilityLabel } from "../../../utils/examVisibility";
import { buildExamPayload } from "../../../utils/examEditorPayload";
import { t } from "../../../i18n";

const INPUT =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200";

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Form soạn bí kíp đầy đủ (thông tin chung → Phần thi → Đề bài → câu hỏi), dùng chung cho "Tạo bí kíp" và
 * "Chỉnh sửa bí kíp". Trang gọi quyết định giá trị khởi tạo (`editor` từ useExamEditor) và cách lưu (`onSave`).
 *
 * @param {"create"|"edit"} action  đổi chữ trên nút và lời nhắc quyền riêng tư
 * @param {(payload) => Promise<void>} onSave  nhận dữ liệu đã kiểm tra, sẵn sàng gửi máy chủ
 */
function ExamEditorForm({
  editor,
  action = "create",
  heading,
  description,
  submitLabel,
  busyLabel,
  busy = false,
  onSave,
  onBack,
  notice = null,
  shareUrl = "",
}) {
  const { values } = editor;
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const creating = action === "create";
  const privacyHint = creating ? t("Hãy chọn quyền riêng tư trước khi tạo bí kíp##hint") : t("Hãy chọn quyền riêng tư trước khi lưu.");

  const handleAudioFile = async (sectionIndex, taskIndex, file) => {
    if (!file) {
      editor.setTaskAudio(sectionIndex, taskIndex, null);
      return;
    }
    if (!file.type.startsWith("audio/")) {
      toast.error(t("Vui lòng chọn file âm thanh."));
      return;
    }
    try {
      editor.setTaskAudio(sectionIndex, taskIndex, await readFileAsDataUrl(file));
    } catch {
      toast.error(t("Không thể đọc file âm thanh. Hãy thử lại."));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const { payload, error, field } = buildExamPayload(values, { action });
    if (error) {
      toast.error(error);
      if (field === "visibility") setPrivacyOpen(true);
      return;
    }
    await onSave(payload);
  };

  const actions = (wide) => (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        onClick={() => setPrivacyOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
      >
        <Lock className="h-4 w-4" />
        {values.visibility ? visibilityLabel(values.visibility) : t("Quyền riêng tư")}
      </button>
      <button
        type="submit"
        disabled={busy || !values.visibility}
        title={!values.visibility ? privacyHint : undefined}
        className={`rounded-xl bg-purple-600 py-3 text-sm font-bold text-white shadow-md transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50 ${wide ? "px-8" : "px-5"}`}
      >
        {busy ? busyLabel : submitLabel}
      </button>
    </div>
  );

  return (
    <div className="gg-launcher-clear min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl">
        <BackButton onClick={onBack} className="mb-4" />

        {notice}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold text-gray-900">{heading}</h1>
            <p className="mt-1 text-sm text-gray-500">{description}</p>
          </div>
          {actions(false)}
        </div>

        <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold tracking-wide text-gray-400 uppercase">{t("Thông tin chung")}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="sm:col-span-2 lg:col-span-3">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t("Tên bí kíp")}</span>
              <input
                type="text"
                value={values.title}
                onChange={(e) => editor.setTitle(e.target.value)}
                placeholder={t("VD: Bí kíp giữa kỳ Tiếng Anh lớp 10")}
                className={INPUT}
                required
              />
            </label>
            <label className="sm:col-span-2 lg:col-span-3">
              <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t("Mô tả bí kíp")}</span>
              <textarea
                value={values.description}
                onChange={(e) => editor.setDescription(e.target.value)}
                rows={3}
                placeholder={t("Ghi chú ngắn về nội dung, đối tượng hoặc mục tiêu của bí kíp...")}
                className={`${INPUT} resize-y`}
              />
            </label>
            <SubjectField choice={values.subject} onChange={editor.setSubject} />
            <GradeField choice={values.grade} onChange={editor.setGrade} />
            <DurationField choice={values.duration} onChange={editor.setDuration} />
          </div>
        </section>

        <section className="space-y-4">
          {values.sections.map((section, index) => (
            <QuestionEditorCard
              key={section.id}
              section={section}
              index={index}
              total={values.sections.length}
              onChange={(next) => editor.updateSection(index, next)}
              onAudioFile={(taskIndex, file) => handleAudioFile(index, taskIndex, file)}
              onRemove={() => editor.removeSection(index)}
            />
          ))}
        </section>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={editor.addSection}
            className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-purple-300 bg-white px-5 py-3 text-sm font-bold text-purple-700 transition hover:border-purple-500 hover:bg-purple-50"
          >
            <Plus className="h-4 w-4" />
            {t("Thêm phần mới")}
          </button>
          {actions(true)}
        </div>
        {!values.visibility ? (
          <p className="mt-3 text-right text-xs font-semibold text-amber-600">
            {t("Chọn quyền riêng tư trước khi tạo bí kíp. Hệ thống không tự gán Công khai hay Riêng tư.")}
          </p>
        ) : null}
      </form>
      <ExamPrivacyModal
        open={privacyOpen}
        value={values.visibility}
        onClose={() => setPrivacyOpen(false)}
        onConfirm={editor.setVisibility}
        shareUrl={shareUrl}
      />
    </div>
  );
}

export default ExamEditorForm;
