import { useLayoutEffect, useRef } from "react";
import { Play } from "lucide-react";

/**
 * Nội dung một thẻ sự kiện trên lịch. Trên lưới giờ, thẻ còn tự đặt vị trí
 * chia cột / gối đầu đã tính sẵn (xem utils/plannerLayout).
 */
function PlannerEventCard({ arg, onStart }) {
  const rootRef = useRef(null);
  const { attachment, layout } = arg.event.extendedProps;

  useLayoutEffect(() => {
    // Bản xem trước khi đang kéo thả giữ nguyên vị trí của FullCalendar
    const harness = rootRef.current?.closest(".fc-timegrid-event-harness");
    if (!harness || arg.isMirror) return;

    const day = harness.closest("[data-date]")?.getAttribute("data-date");
    const position = layout?.[day];
    if (!position) {
      harness.removeAttribute("data-gg-layout");
      return;
    }
    harness.style.setProperty("--gg-left", position.left);
    harness.style.setProperty("--gg-right", position.right);
    harness.style.setProperty("--gg-z", position.z);
    harness.setAttribute("data-gg-layout", "");
  });

  return (
    <div ref={rootRef} className="fc-gg-event">
      <div className="fc-gg-event__title">{arg.event.title}</div>
      {arg.timeText ? <div className="fc-gg-event__time">{arg.timeText}</div> : null}
      {attachment ? (
        <button
          type="button"
          className="fc-gg-event__start"
          onMouseDown={(e) => e.stopPropagation()}
          // Không để Enter / Space trên nút này mở khung chi tiết của thẻ
          onKeyDown={(e) => e.stopPropagation()}
          onClick={(e) => onStart(attachment, e)}
        >
          <Play className="h-3 w-3 shrink-0" />
          <span className="truncate">Bắt đầu học</span>
        </button>
      ) : null}
    </div>
  );
}

export default PlannerEventCard;
