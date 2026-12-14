import { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { getApiErrorMessage, isTokenValid } from "../api/client";
import { completeStudySet } from "../api/progressApi";
import { t } from "../i18n";

/**
 * Báo máy chủ khi một vòng học đi hết bộ thẻ (duyệt hoặc phân loại): XP và GGCoin chỉ tính một lần mỗi bộ,
 * máy chủ tự kiểm tra. Khách chưa đăng nhập thì không gửi.
 */
export default function useStudyCompletion(setId, cards, done) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (!done || sentRef.current || !setId || !isTokenValid()) return;
    sentRef.current = true;
    completeStudySet(setId, cards.map((card) => card.id)).catch((error) => {
      // Cho gửi lại ở vòng học sau
      sentRef.current = false;
      toast.error(t("Chưa lưu được tiến độ học: {message}", { message: getApiErrorMessage(error) }), {
        id: "study-progress",
      });
    });
  }, [setId, cards, done]);
}
