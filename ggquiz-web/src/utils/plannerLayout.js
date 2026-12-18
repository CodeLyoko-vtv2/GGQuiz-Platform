/**
 * Xếp các sự kiện trùng giờ trên lưới giờ theo kiểu Google Lịch:
 * bắt đầu gần nhau thì chia cột đứng cạnh nhau, bắt đầu muộn hơn thì gối đầu lên
 * thẻ trước (lùi vào một chút) mà không che tiêu đề của thẻ nằm dưới.
 */
import { addDays, dateKey, startOfDay } from "./plannerRecurrence";

const MINUTE = 60000;
// Lưới giờ cao 50px mỗi giờ. Phần đầu thẻ cần lộ ra: tiêu đề + giờ (~32px),
// thêm nút "Bắt đầu học" nếu có bài đính kèm (~48px).
const HEADER_MINUTES = 40;
const HEADER_WITH_ACTION_MINUTES = 60;
// Dùng cho eventMinHeight của FullCalendar: sự kiện rất ngắn vẫn cao chừng này
export const MIN_EVENT_HEIGHT = 20;
const MIN_EVENT_MINUTES = 24;
const INDENT_PX = 12;
const MAX_INDENT_LEVEL = 3;

const overlaps = (a, b) => a.start < b.visualEnd && b.start < a.visualEnd;

function placeCluster(cluster, positions) {
  const columns = [];

  cluster.forEach((segment) => {
    const clashes = columns.map((items) => items.filter((it) => overlaps(it, segment)));
    // Ưu tiên cột còn trống, rồi mới gối đầu lên cột phải nhất không bị che tiêu đề
    let column = clashes.findIndex((items) => items.length === 0);
    for (let i = columns.length - 1; column === -1 && i >= 0; i -= 1) {
      if (clashes[i].every((it) => segment.start >= it.headerEnd)) column = i;
    }
    if (column === -1) {
      column = columns.length;
      columns.push([]);
    }
    const below = clashes[column] || [];
    segment.column = column;
    segment.depth = below.length ? Math.max(...below.map((it) => it.depth)) + 1 : 0;
    columns[column].push(segment);
  });

  const total = columns.length;
  cluster.forEach((segment, index) => {
    // Nới sang phải chừng nào thẻ nằm đè lên không che mất phần đầu của thẻ này
    let end = segment.column + 1;
    while (
      end < total &&
      columns[end].every((it) => !overlaps(it, segment) || it.start >= segment.headerEnd)
    ) {
      end += 1;
    }
    const indent = Math.min(segment.depth, MAX_INDENT_LEVEL) * INDENT_PX;
    positions.set(segment.key, {
      left: `calc(${(segment.column / total) * 100}% + ${indent}px)`,
      right: `${(1 - end / total) * 100}%`,
      z: index + 1,
    });
  });
}

/** Các đoạn trong cùng MỘT ngày: { key, start, end, hasAction } (mốc thời gian tính bằng ms). */
export function layoutDay(segments) {
  const sorted = segments
    .map((segment) => ({
      ...segment,
      visualEnd: Math.max(segment.end, segment.start + MIN_EVENT_MINUTES * MINUTE),
      headerEnd:
        segment.start +
        (segment.hasAction ? HEADER_WITH_ACTION_MINUTES : HEADER_MINUTES) * MINUTE,
    }))
    .sort((a, b) => a.start - b.start || b.end - a.end || a.key.localeCompare(b.key));

  const positions = new Map();
  let cluster = [];
  let clusterEnd = -Infinity;
  sorted.forEach((segment) => {
    if (cluster.length && segment.start >= clusterEnd) {
      placeCluster(cluster, positions);
      cluster = [];
    }
    cluster.push(segment);
    clusterEnd = Math.max(clusterEnd, segment.visualEnd);
  });
  if (cluster.length) placeCluster(cluster, positions);
  return positions;
}

/**
 * Vị trí của mọi sự kiện có giờ: { [id]: { [YYYY-MM-DD]: { left, right, z } } }.
 * `start` / `end` của buổi truyền vào là giờ hiển thị (xem plannerDisplay).
 * Sự kiện kéo qua nửa đêm có một vị trí riêng ở mỗi ngày.
 */
export function layoutTimedEvents(occurrences) {
  const days = new Map();

  occurrences.forEach((item) => {
    if (item.allDay) return;
    const start = new Date(item.start).getTime();
    const end = Math.max(new Date(item.end || item.start).getTime(), start + 1);
    let day = startOfDay(start);
    while (day.getTime() < end) {
      const next = addDays(day, 1);
      const key = dateKey(day);
      if (!days.has(key)) days.set(key, []);
      days.get(key).push({
        key: item.id,
        start: Math.max(start, day.getTime()),
        end: Math.min(end, next.getTime()),
        hasAction: Boolean(item.attachment),
      });
      day = next;
    }
  });

  const result = {};
  days.forEach((segments, dayKey) => {
    layoutDay(segments).forEach((position, id) => {
      result[id] = { ...result[id], [dayKey]: position };
    });
  });
  return result;
}
