import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { practiceErrorMessage, submitPractice } from "../api/examApi";
import { scoreExam } from "../domain/examScoringEngine";
import { t } from "../i18n";

/**
 * Chấm một bài thi thử: trình duyệt chấm ngay phần có đáp án, rồi máy chủ ghi nhận lượt thi
 * và cho Trợ thủ linh thú chấm phần tự luận.
 *
 * `grade`: { result, comments, overallComment, error, fromServer }
 */
export default function usePracticeGrading(examId) {
  const [grade, setGrade] = useState(null);
  const [grading, setGrading] = useState(false);
  const submissionRef = useRef(null);
  const recordedRef = useRef(false);

  const send = async () => {
    const { answers, local } = submissionRef.current;
    setGrading(true);
    try {
      const data = await submitPractice(examId, answers, { regrade: recordedRef.current });
      recordedRef.current = true;
      setGrade({
        result: data.result,
        comments: data.comments || {},
        overallComment: data.overallComment || "",
        error: data.aiError || "",
        fromServer: true,
      });
    } catch (error) {
      const message = practiceErrorMessage(error);
      // Không có câu tự luận thì điểm trên máy đã đủ, chỉ báo là chưa ghi được lượt thi
      if (local.pendingCount) setGrade((current) => ({ ...current, error: message }));
      else toast.error(t("Chưa ghi nhận được lượt thi: {message}", { message }), { id: "practice-record" });
    } finally {
      setGrading(false);
    }
  };

  const submit = (questions, answers) => {
    const local = scoreExam(questions, answers);
    submissionRef.current = { answers, local };
    setGrade({ result: local, comments: {}, overallComment: "", error: "", fromServer: false });
    send();
  };

  return { grade, grading, submit, retry: send };
}
