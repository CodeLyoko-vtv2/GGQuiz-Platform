/**
 * Biên giữa dữ liệu (mốc UTC) và giao diện lịch (giờ đồng hồ của múi giờ người xem).
 */
import { addDays, expandEvents } from "./plannerRecurrence";
import { toWall } from "./zonedTime";

/**
 * Các buổi có thể rơi vào khoảng ngày đang xem (wall date), vẫn là mốc UTC.
 * Nới 2 ngày mỗi phía vì giờ đồng hồ giữa hai múi giờ có thể lệch hơn một ngày.
 */
export function occurrencesInView(events, from, to) {
  return expandEvents(events, addDays(from, -2), addDays(to, 2)).filter(
    (item) => !Number.isNaN(new Date(item.start).getTime())
  );
}

/**
 * Bản hiển thị của một buổi: `start` / `end` là wall date dạng ISO.
 * Sự kiện cả ngày là ngày lịch của múi giờ sự kiện, người xem ở đâu cũng thấy đúng ngày đó.
 */
export function toDisplay(occurrence, timeZone) {
  const zone = occurrence.allDay ? occurrence.timeZone : timeZone;
  return {
    ...occurrence,
    start: toWall(occurrence.start, zone).toISOString(),
    end: toWall(occurrence.end || occurrence.start, zone).toISOString(),
  };
}
