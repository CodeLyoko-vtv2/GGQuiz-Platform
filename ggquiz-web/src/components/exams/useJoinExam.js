import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../api/client";
import { t } from "../../i18n";
import { blockedByActiveRoom, handleActiveRoomError } from "./activeRoom/activeRoomStore";

/** Vào phòng thi bằng mã: dùng chung cho hộp thoại và thẻ nhanh trên thanh điều hướng. */
export default function useJoinExam(onJoined) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const join = async (rawCode) => {
    const code = String(rawCode || "").trim().toUpperCase();
    if (code.length < 4) {
      toast.error(t("Vui lòng nhập mã phòng thi."));
      return;
    }
    setLoading(true);
    // Nhập lại mã của chính phòng đang thi thì vẫn vào lại được
    if (await blockedByActiveRoom((active) => active.code === code)) {
      setLoading(false);
      onJoined?.();
      return;
    }
    try {
      const { data } = await api.post("/live-exams/join", { code });
      const { session } = data;
      onJoined?.();
      // Kỳ thi đã kết thúc: người từng dự thi nhập lại mã để xem kết quả của mình
      if (session.status === "ended") {
        navigate(`/exams/${session.exam.id}/results/${session.id}`);
        return;
      }
      toast.success(t("Đã vào phòng thi."));
      navigate(`/live/${session.id}/take`);
    } catch (err) {
      if (handleActiveRoomError(err)) onJoined?.();
      else toast.error(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return { join, loading };
}
