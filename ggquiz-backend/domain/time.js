// Quy ước thời gian: mốc thời gian luôn là UTC (Date / ISO-8601 có "Z"). Ranh giới ngày phụ
// thuộc người xem nên tính theo múi giờ IANA truyền vào, không bao giờ theo múi giờ máy chủ.

const DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";
const DAY_MS = 86400000;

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

/** Tên IANA chuẩn của múi giờ client gửi lên; thiếu hoặc sai thì dùng mặc định. */
function resolveTimeZone(value) {
  const zone = String(value || "").trim();
  // Intl còn nhận cả độ lệch cố định kiểu "+07:00", không phải múi giờ IANA
  if (!/^[A-Za-z]/.test(zone)) return DEFAULT_TIME_ZONE;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** Số trên đồng hồ tại `timeZone`, ghi vào các trường UTC của một Date. */
function toWall(instant, timeZone) {
  const date = new Date(instant);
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

/** Ngày lịch "YYYY-MM-DD" của một mốc thời gian, nhìn từ `timeZone`. */
const dayKey = (instant, timeZone) => toWall(instant, timeZone).toISOString().slice(0, 10);

/** Cộng ngày trên lịch (không phải cộng giờ thật). */
const addDays = (key, days) =>
  new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/** Ngày thứ Hai "YYYY-MM-DD" của tuần chứa ngày `key` (tuần bắt đầu từ thứ Hai). */
function weekStartKey(key) {
  // getUTCDay: 0 là Chủ nhật
  const weekday = new Date(`${key}T00:00:00Z`).getUTCDay();
  return addDays(key, -((weekday + 6) % 7));
}

/** Mốc thật bắt đầu ngày `key` tại `timeZone`. */
function startOfDay(key, timeZone) {
  const wall = Date.parse(`${key}T00:00:00Z`);
  const offsetAt = (ms) => toWall(ms, timeZone).getTime() - ms;
  const candidates = [wall - offsetAt(wall - DAY_MS), wall - offsetAt(wall + DAY_MS)];
  const exact = candidates.filter((ms) => ms + offsetAt(ms) === wall);
  // Không có 0 giờ (đổi giờ mùa hè lúc nửa đêm): ngày bắt đầu ngay sau khoảng nhảy
  return new Date(exact.length ? Math.min(...exact) : candidates[0]);
}

/**
 * Ngày lịch thuần như ngày sinh: lưu là 0 giờ UTC và không quy đổi múi giờ.
 * Chỉ nhận "YYYY-MM-DD" (hoặc chính giá trị đã lưu); chuỗi khác trả về null.
 */
function parseCalendarDate(value) {
  const match = /^(\d{4}-\d{2}-\d{2})(T00:00:00(\.000)?Z)?$/.exec(String(value));
  if (!match) return null;
  const date = new Date(`${match[1]}T00:00:00Z`);
  // "2000-02-30" bị đẩy sang tháng 3 nên phải so lại
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(match[1]) ? date : null;
}

module.exports = {
  DEFAULT_TIME_ZONE,
  resolveTimeZone,
  dayKey,
  addDays,
  weekStartKey,
  startOfDay,
  parseCalendarDate,
};
