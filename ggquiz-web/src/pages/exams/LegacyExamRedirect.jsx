import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import api, { getApiErrorMessage } from "../../api/client";
import { t } from "../../i18n";
import ThematicLoader from "../../components/common/ThematicLoader";

/**
 * Liên kết kiểu cũ không có mã đề (đã gửi trong thông báo): hỏi máy chủ đợt thi thuộc đề nào
 * rồi chuyển sang trang chấm thi / kết quả của đề đó. section: "grading" | "results".
 */
function LegacyExamRedirect({ section }) {
  const params = useParams();
  const sessionId = params.sessionId || params.id;
  const { participantId } = params;
  const [to, setTo] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/live-exams/${sessionId}`)
      .then(({ data }) => {
        if (cancelled) return;
        const base = `/exams/${data.session.exam.id}/${section}/${sessionId}`;
        setTo(participantId ? `${base}/${participantId}` : base);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [sessionId, participantId, section]);

  if (to) return <Navigate to={to} replace />;

  return (
    <div className="px-6 py-16 text-center text-sm text-gg-muted">
      {error ? (
        <>
          <p className="font-semibold text-rose-600">{error}</p>
          <Link to="/practice-tests" className="gg-btn mt-4 px-4 py-2 text-sm">
            {t("Về trang Bí kíp luyện rồng")}
          </Link>
        </>
      ) : (
        <ThematicLoader label={t("Đang chuyển trang...")} />
      )}
    </div>
  );
}

export default LegacyExamRedirect;
