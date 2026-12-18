// Phần nặng của hướng dẫn (các bước của mọi bộ hướng dẫn và khung đèn chiếu), tách thành gói riêng:
// TourHost chỉ tải nó khi có một bộ hướng dẫn đang chạy.
import { useEffect } from "react";
import SpotlightTour from "./SpotlightTour";
import { endTour } from "./tourStore";
import { TOURS } from "./tours";

function TourRunner({ tour, onStep }) {
  const known = Boolean(TOURS[tour]);
  // Tên bộ hướng dẫn không tồn tại: kết thúc luôn để không chặn bộ khác
  useEffect(() => {
    if (!known) endTour();
  }, [known]);

  if (!known) return null;
  return <SpotlightTour key={tour} steps={TOURS[tour]()} onStep={onStep} onClose={endTour} />;
}

export default TourRunner;
