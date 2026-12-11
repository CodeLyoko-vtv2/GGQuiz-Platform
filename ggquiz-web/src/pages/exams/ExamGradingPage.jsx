import { useParams } from "react-router-dom";
import ExamScopedGrading from "../../components/grading/ExamScopedGrading";

function ExamGradingPage() {
  const { id, sessionId } = useParams();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 text-gg-text sm:px-8">
      <ExamScopedGrading key={id} examId={id} sessionId={sessionId} />
    </div>
  );
}

export default ExamGradingPage;
