import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import SpotlightTour from "./SpotlightTour";
import useAutoTour from "./useAutoTour";
import { endTour, useActiveTour } from "./tourStore";
import { TOURS } from "./tours";
import { isTokenValid } from "../../api/client";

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

  if (!active || !TOURS[active]) return null;

  return (
    <SpotlightTour
      key={active}
      steps={TOURS[active]()}
      onStep={(step) => onMenu(Boolean(step.menu) && window.innerWidth < 768)}
      onClose={endTour}
    />
  );
}

export default TourHost;
