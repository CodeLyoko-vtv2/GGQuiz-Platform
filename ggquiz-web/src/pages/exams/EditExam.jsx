import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { AlertTriangle } from "lucide-react";
import api, { getApiErrorMessage, getStoredUser } from "../../api/client";
import ExamEditorForm from "../../components/exams/editor/ExamEditorForm";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import useExamEditor, { examToValues } from "../../hooks/useExamEditor";
import { findTextMismatches, questionsToSections } from "../../domain/examSections";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

/** Câu soạn bằng chữ không đọc lại được y như cũ: nhắc người dùng kiểm tra trước khi lưu. */
function MismatchNotice({ numbers }) {
  if (!numbers.length) return null;
  return (
    <div className="mb-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        {t("Hãy kiểm tra lại câu {numbers} trước khi lưu: nội dung có dòng trông giống đáp án hoặc lời giải nên có thể được đọc khác đi.", {
          numbers: numbers.slice(0, 12).join(", ") + (numbers.length > 12 ? "…" : ""),
        })}
      </p>
    </div>
  );
}

/**
 * "Chỉnh sửa bí kíp": cùng form với "Tạo bí kíp" (ExamEditorForm), nạp sẵn toàn bộ bí kíp kể cả câu hỏi.
 * Máy chủ giữ id các câu không đổi nên kết quả thi cũ vẫn trỏ đúng câu (domain/examQuestionSync.js).
 */
function EditExam() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const meId = getStoredUser()?.id;
  const editor = useExamEditor();
  const { reset } = editor;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mismatches, setMismatches] = useState([]);
  const [leaveOpen, setLeaveOpen] = useState(false);
  // Giá trị lúc mở trang (JSON) để biết người dùng đã sửa gì chưa
  const [initialSnapshot, setInitialSnapshot] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchExam = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/exams/${id}`);
        const exam = data.exam;
        if (!exam) throw new Error("missing");
        if (meId == null || Number(meId) !== Number(exam.userId)) {
          toast.error(t("Chỉ người tạo bí kíp mới được chỉnh sửa."));
          navigate(`/exams/${id}`, { replace: true });
          return;
        }
        if (cancelled) return;
        const questions = exam.questions || [];
        const sections = questionsToSections(questions, {
          fallbackTitle: (index) => t("Phần {number}", { number: index + 1 }),
        });
        const values = examToValues(exam, sections);
        setInitialSnapshot(JSON.stringify(values));
        reset(values);
        setMismatches(findTextMismatches(questions, sections));
      } catch (err) {
        if (!cancelled) {
          toast.error(getApiErrorMessage(err));
          navigate("/practice-tests", { replace: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchExam();
    return () => {
      cancelled = true;
    };
  }, [id, meId, navigate, reset]);

  const dirty = useMemo(
    () => !loading && JSON.stringify(editor.values) !== initialSnapshot,
    [editor.values, loading, initialSnapshot]
  );

  // Mở từ trang chi tiết thì lùi về đúng trang đó (trang tự tải lại dữ liệu mới), không chồng thêm lịch sử
  const fromDetail = Boolean(location.state?.fromDetail) && window.history.state?.idx > 0;
  const leave = () => (fromDetail ? navigate(-1) : navigate(`/exams/${id}`, { replace: true }));

  const handleBack = () => {
    if (dirty) {
      setLeaveOpen(true);
      return;
    }
    leave();
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const { data } = await api.put(`/exams/${id}`, payload);
      if (!data.questionsUpdated) {
        // Máy chủ phiên bản cũ chỉ lưu thông tin chung và bỏ qua phần câu hỏi
        toast.error(t("Đã lưu thông tin chung nhưng máy chủ chưa hỗ trợ sửa câu hỏi. Hãy cập nhật máy chủ rồi lưu lại."));
        setSaving(false);
        return;
      }
      toast.success(t("Đã cập nhật bí kíp."));
      // Thay trang sửa bằng trang chi tiết: "Quay lại" ở trang chi tiết không vòng về form sửa
      leave();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-50 px-8 py-12">
        <ThematicLoader size="page" label={t("Đang tải bí kíp...")} />
      </div>
    );
  }

  return (
    <>
      <ExamEditorForm
        editor={editor}
        action="edit"
        heading={t("Chỉnh sửa bí kíp")}
        description={t("Sửa thông tin chung, phần thi, đề bài và từng câu hỏi. Câu không đổi vẫn giữ kết quả thi cũ.")}
        submitLabel={t("Lưu bí kíp")}
        busyLabel={t("Đang lưu...")}
        busy={saving}
        onSave={handleSave}
        onBack={handleBack}
        notice={<MismatchNotice numbers={mismatches} />}
        shareUrl={`${window.location.origin}/exams/${id}`}
      />
      <ConfirmDialog
        open={leaveOpen}
        tone="danger"
        title={t("Bỏ các thay đổi chưa lưu?")}
        message={t("Những gì bạn vừa sửa trong bí kíp này sẽ mất nếu rời trang bây giờ.")}
        cancelLabel={t("Tiếp tục chỉnh sửa")}
        confirmLabel={t("Bỏ thay đổi")}
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => {
          setLeaveOpen(false);
          leave();
        }}
      />
    </>
  );
}

export default EditExam;
