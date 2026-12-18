import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ClipboardPen, Play, Radio, ShieldCheck, Trophy } from "lucide-react";
import { getApiErrorMessage } from "../../api/client";
import { createLiveSession } from "../../api/liveExamApi";
import { AD_PLACEMENTS } from "../../ads/adConfig";
import { showInterstitial } from "../../ads/interstitial";
import { isPlainClick } from "../../hooks/useZoomOpen";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import { stageQuery } from "../../utils/stageEvidence";
import { blockedByActiveRoom, handleActiveRoomError } from "./activeRoom/activeRoomStore";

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
  const [searchParams] = useSearchParams();
  const [hosting, setHosting] = useState(false);

  const host = async () => {
    if (hosting) return;
    setHosting(true);
    // Đang tổ chức phòng của chính đề này thì máy chủ mở lại phòng đó; phòng khác thì phải kết thúc trước
    if (await blockedByActiveRoom((active) => active.role === "host" && Number(active.examId) === Number(examId))) {
      setHosting(false);
      return;
    }
    try {
      const session = await createLiveSession(examId);
      navigate(`/live/${session.id}`);
    } catch (error) {
      if (!handleActiveRoomError(error)) toast.error(getApiErrorMessage(error));
      setHosting(false);
    }
  };

  // Đang làm chặng hành trang thì trang làm bài giữ ?backpack=&stage= để xét chặng ngay khi có điểm
  const practicePath = `/exams/${examId}/take${stageQuery(searchParams)}`;
  const practice = async (event) => {
    // Bấm kèm phím để mở thẻ mới thì giữ nguyên hành vi của liên kết
    if (!isPlainClick(event)) return;
    event.preventDefault();
    if (await showInterstitial(AD_PLACEMENTS.examPractice)) navigate(practicePath);
  };

  return (
    <section className={`mb-8 grid gap-4 ${isOwner ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
      <ActionCard
        eyebrow={t("Luyện tập")}
        icon={Play}
        description={t("Luyện bí kíp online, chấm ngay khi nộp. Điểm không tính vào kỳ thi thật.")}
      >
        <Link to={practicePath} onClick={practice} className={primaryClass}>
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
