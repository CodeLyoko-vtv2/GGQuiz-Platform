import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../api/client";
import DraftDialog from "../../components/drafts/DraftDialog";
import DraftNotice from "../../components/drafts/DraftNotice";
import ExamEditorForm from "../../components/exams/editor/ExamEditorForm";
import useFormDraft from "../../hooks/useFormDraft";
import useExamEditor, { blankExamValues, draftToValues } from "../../hooks/useExamEditor";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

function CreateExam() {
  const navigate = useNavigate();
  const editor = useExamEditor();
  const [saving, setSaving] = useState(false);
  const [draftDialogOpen, setDraftDialogOpen] = useState(false);
  const [draftBusy, setDraftBusy] = useState(false);

  const draft = useFormDraft("exam", (data) => editor.reset(draftToValues(data)));

  const goBack = () => {
    // idx = 0 nghĩa là mở thẳng trang này, không có trang trước trong ứng dụng
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/practice-tests");
    }
  };

  const handleBack = () => {
    if (editor.hasContent) {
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
      await draft.save(editor.values);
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
    editor.reset(blankExamValues());
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const { data } = await api.post("/exams", payload);
      toast.success(t("Đã tạo bí kíp!"));
      await draft.clear().catch(() => toast.error(t("Bí kíp đã tạo nhưng chưa xóa được bản nháp cũ.")));
      // Thay trang tạo bằng trang chi tiết: "Quay lại" của trình duyệt không mở lại form vừa gửi
      navigate(`/exams/${data.exam.id}`, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setSaving(false);
    }
  };

  if (!draft.ready) {
    return <ThematicLoader size="page" label={t("Đang tải...")} />;
  }

  return (
    <>
      <ExamEditorForm
        editor={editor}
        action="create"
        heading={t("Tạo bí kíp")}
        description={t("Mỗi phần thi chứa nhiều đề bài. Mỗi đề bài chọn dạng riêng rồi dán bộ câu hỏi.")}
        submitLabel={t("Tạo bí kíp")}
        busyLabel={t("Đang tạo...")}
        busy={saving}
        onSave={handleSave}
        onBack={handleBack}
        notice={draft.restored ? <DraftNotice onClear={resetForm} /> : null}
      />
      <DraftDialog
        open={draftDialogOpen}
        subject={t("bí kíp")}
        busy={draftBusy}
        onClose={() => setDraftDialogOpen(false)}
        onDiscard={discardDraft}
        onSave={saveDraft}
      />
    </>
  );
}

export default CreateExam;
