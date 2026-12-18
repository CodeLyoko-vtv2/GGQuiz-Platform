import { Suspense, lazy, useEffect } from "react";
import { useLocation } from "react-router-dom";
import useAutoTour from "./useAutoTour";
import { useActiveTour } from "./tourStore";
import { isTokenValid } from "../../api/client";

// Các bước và khung đèn chiếu chỉ tải khi một bộ hướng dẫn bắt đầu
const TourRunner = lazy(() => import("./TourRunner"));

/**
 * Chạy bộ hướng dẫn đang chọn và tự mở hướng dẫn toàn trang ở lần truy cập đầu tiên.
 * `onStart`: đóng các khung đang che trang; `onMenu`: mở / đóng ngăn kéo điều hướng trên điện thoại.
 */
function TourHost({ onStart, onMenu }) {
  const active = useActiveTour();
  const { pathname } = useLocation();
  // Khách không có thanh đầy đủ; người vào bằng liên kết phòng thi thì đừng chắn đường
  useAutoTour("global", isTokenValid() && !pathname.startsWith("/join/"), { delay: 500, keepOnLeave: true });

  useEffect(() => {
    if (active) onStart();
    else onMenu(false);
  }, [active]);

  if (!active) return null;

  return (
    <Suspense fallback={null}>
      <TourRunner tour={active} onStep={(step) => onMenu(Boolean(step.menu) && window.innerWidth < 768)} />
    </Suspense>
  );
}

export default TourHost;
