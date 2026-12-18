/**
 * Quy đổi giữa mốc thời gian thật (UTC) và giờ đồng hồ tại một múi giờ IANA.
 *
 * "Wall date" là Date mà các trường UTC (getUTCHours...) mang đúng số trên đồng hồ tại múi giờ đó.
 * Tính toán lịch (cộng ngày, đặt giờ) làm trên wall date bằng getUTC / setUTC nên không dính giờ
 * mùa hè của máy người dùng; chỉ quy đổi ở biên bằng toWall / fromWall. Hàm thuần, không I/O.
 */
export const DAY_MS = 86400000;

const formatters = new Map();

function formatterFor(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    );
  }
  return formatters.get(timeZone);
}

export function isValidTimeZone(timeZone) {
  try {
    formatterFor(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** Mốc thật -> wall date tại `timeZone`. Giá trị không hợp lệ trả về Invalid Date. */
export function toWall(instant, timeZone) {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) return date;
  const parts = {};
  formatterFor(timeZone)
    .formatToParts(date)
    .forEach(({ type, value }) => {
      parts[type] = Number(value);
    });
  // setUTCFullYear chứ không dùng Date.UTC, vốn hiểu năm 2 thành 1902 (gõ dở ô năm)
  const wall = new Date(date);
  wall.setUTCFullYear(parts.year, parts.month - 1, parts.day);
  wall.setUTCHours(parts.hour, parts.minute, parts.second);
  return wall;
}

const offsetAt = (ms, timeZone) => toWall(ms, timeZone).getTime() - ms;

/**
 * Wall date tại `timeZone` -> mốc thật.
 * Giờ không tồn tại (đồng hồ nhảy tới) được đẩy sang sau khoảng nhảy, như iCalendar.
 * Giờ lặp hai lần (đồng hồ lùi lại) lấy lần đầu, hoặc lần gần `near` nhất nếu có.
 */
export function fromWall(wall, timeZone, near) {
  const time = new Date(wall).getTime();
  if (Number.isNaN(time)) return new Date(time);
  const before = offsetAt(time - DAY_MS, timeZone);
  const after = offsetAt(time + DAY_MS, timeZone);
  const matches = [time - before, time - after].filter(
    (ms) => ms + offsetAt(ms, timeZone) === time
  );
  if (matches.length === 0) return new Date(time - before);
  if (near === undefined) return new Date(Math.min(...matches));
  const target = new Date(near).getTime();
  return new Date(matches.sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0]);
}

/** Độ lệch so với UTC, tính bằng phút, tại thời điểm `now`. */
export const offsetMinutes = (timeZone, now = Date.now()) => Math.round(offsetAt(now, timeZone) / 60000);

/** "GMT+7", "GMT-4", "GMT+5:30" tại thời điểm `now`. */
export function offsetLabel(timeZone, now = Date.now()) {
  const minutes = offsetMinutes(timeZone, now);
  const abs = Math.abs(minutes);
  const rest = abs % 60 ? `:${String(abs % 60).padStart(2, "0")}` : "";
  return `GMT${minutes < 0 ? "-" : "+"}${Math.floor(abs / 60)}${rest}`;
}
