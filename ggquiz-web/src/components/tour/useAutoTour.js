import { useEffect } from "react";
import { cancelTour, hasSeenTour, requestAutoTour } from "./tourStore";

// Đang mở hộp thoại khác (tạo hành trang, nạp GGCoin...) thì đợi đóng rồi mới hướng dẫn
const busy = () => Boolean(document.querySelector(".gg-dialog:not(.gg-tour__card)"));

/**
 * Tự mở bộ hướng dẫn `id` đúng một lần, sau khi trang đã sẵn sàng (`ready`).
 * `keepOnLeave`: hướng dẫn toàn trang không bị bỏ khi khung trang được dựng lại.
 */
export default function useAutoTour(id, ready, { delay = 900, keepOnLeave = false } = {}) {
  useEffect(() => {
    if (!ready || hasSeenTour(id)) return undefined;
    let timer;
    const attempt = () => {
      if (busy()) timer = setTimeout(attempt, 800);
      else requestAutoTour(id);
    };
    timer = setTimeout(attempt, delay);
    return () => clearTimeout(timer);
  }, [id, ready, delay]);

  useEffect(() => (keepOnLeave ? undefined : () => cancelTour(id)), [id, keepOnLeave]);
}
