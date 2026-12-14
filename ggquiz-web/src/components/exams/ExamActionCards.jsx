import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ClipboardPen, Play, Radio, ShieldCheck, Trophy } from "lucide-react";
import { getApiErrorMessage } from "../../api/client";
import { createLiveSession } from "../../api/liveExamApi";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Padlock from "../shop/Padlock";
import { openIfLocked } from "../shop/unlockStore";
import useFeatureLock from "../../hooks/useFeatureLock";

const primaryClass =
  "gg-btn-primary px-6 py-2.5 text-sm whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60";
const secondaryClass = "gg-btn px-6 py-2.5 text-sm whitespace-nowrap";

function ActionCard({ eyebrow, icon: Icon, description, children }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-5 py-6 text-center shadow-sm">
      <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase">
        <Icon className="h-3.5 w-3.5" />
        {eyebrow}
      </p>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
      <div className="mt-auto pt-4">{children}</div>
    </div>
  );
}

/**
 * Thẻ hành động trên trang đề thi. Người tạo đề: thi thử, tổ chức thi, chấm thi.
 * Thí sinh chỉ có thi thử và kết quả; vào phòng thi bằng mã nằm ở thanh trên cùng và trang Đề thi.
 */
function ExamActionCards({ examId, isOwner }) {
  const navigate = useNavigate();
  const [hosting, setHosting] = useState(false);
  const unlimited = useFeatureLock("unlimited_live");

  const host = async () => {
    if (hosting) return;
    setHosting(true);
    try {
      const session = await createLiveSession(examId);
      navigate(`/live/${session.id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      openIfLocked(error);
      setHosting(false);
    }
  };

  return (
    <section className={`mb-8 grid gap-4 ${isOwner ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
      <ActionCard
        eyebrow={t("Luyện tập")}
        icon={Play}
        description={t("Luyện bí kíp online, chấm ngay khi nộp. Điểm không tính vào kỳ thi thật.")}
      >
        <Link to={`/exams/${examId}/take`} className={primaryClass}>
          <Play className="h-4 w-4" />
          {t("Thi thử")}
        </Link>
      </ActionCard>

      {isOwner ? (
        <>
          <ActionCard
            eyebrow={t("Tổ chức thi")}
            icon={Radio}
            description={t("Tạo phòng thi thật, phát mã cho học sinh và giám sát gian lận.")}
          >
            <button type="button" onClick={host} disabled={hosting} className={secondaryClass}>
              {hosting ? <ThematicLoader size="inline" /> : <ShieldCheck className="h-4 w-4" />}
              {hosting ? t("Đang mở phòng...") : t("Tổ chức thi")}
            </button>
            {unlimited.locked ? (
              <button
                type="button"
                onClick={unlimited.open}
                className="mt-2 flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-gg-muted hover:text-gg-text"
              >
                <Padlock className="gg-padlock--mini h-4 w-4" />
                {t("Mỗi bí kíp tổ chức 1 lần. Mở khóa vô hạn")}
              </button>
            ) : null}
          </ActionCard>
          <ActionCard
            eyebrow={t("Quản lý đánh giá")}
            icon={ClipboardPen}
            description={t("Xem các đợt thi của bí kíp này, chấm bài và công bố điểm.")}
          >
            <Link to={`/exams/${examId}/grading`} className={secondaryClass}>
              <ClipboardPen className="h-4 w-4" />
              {t("Chấm thi")}
            </Link>
          </ActionCard>
        </>
      ) : (
        <ActionCard
          eyebrow={t("Tra cứu điểm")}
          icon={Trophy}
          description={t("Xem điểm thi thật của bạn ở bí kíp này và gửi yêu cầu phúc khảo.")}
        >
          <Link to={`/exams/${examId}/results`} className={secondaryClass}>
            <Trophy className="h-4 w-4" />
            {t("Kết quả thi")}
          </Link>
        </ActionCard>
      )}
    </section>
  );
}

export default ExamActionCards;
