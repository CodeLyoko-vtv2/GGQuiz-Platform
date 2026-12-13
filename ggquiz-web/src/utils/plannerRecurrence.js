/**
 * Quy tắc lặp được tính trên giờ đồng hồ của múi giờ sự kiện (`event.timeZone`), nên buổi 9:00
 * vẫn là 9:00 sau khi đổi giờ mùa hè. `start` / `end` lưu và trả ra luôn là ISO-8601 UTC.
 * Các hàm làm việc với "ngày" nhận wall date (xem utils/zonedTime).
 */
import { DAY_MS, fromWall, toWall } from "./zonedTime";
import { getLocale, msg, t } from "../i18n";

const WEEKDAY_FULL = [
  msg("Chủ nhật"),
  msg("Thứ hai"),
  msg("Thứ ba"),
  msg("Thứ tư"),
  msg("Thứ năm"),
  msg("Thứ sáu"),
  msg("Thứ bảy"),
];

export function isLastWeekdayOfMonth(date) {
  const next = new Date(date);
  next.setUTCDate(date.getUTCDate() + 7);
  return next.getUTCMonth() !== date.getUTCMonth();
}

export function startOfDay(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

function monthDiff(from, to) {
  return (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
}

function startOfWeekMon(date) {
  const d = startOfDay(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d;
}

function weeksBetween(from, to) {
  return Math.round((startOfWeekMon(to) - startOfWeekMon(from)) / (7 * DAY_MS));
}

/** Giờ bắt đầu của sự kiện trên đồng hồ của chính múi giờ nó. */
export function wallStartOf(event) {
  return toWall(event.start, event.timeZone);
}

/** Số ms từ 0 giờ đến giờ ghi trên wall date. */
export function timeOfDay(wall) {
  return wall - startOfDay(wall);
}

/** Độ dài mỗi buổi: sự kiện cả ngày đếm theo ngày lịch, sự kiện có giờ theo thời gian thật. */
export function spanOf(event) {
  if (event.allDay) {
    const end = toWall(event.end || event.start, event.timeZone);
    return { days: Math.max(1, Math.round((end - wallStartOf(event)) / DAY_MS)) };
  }
  const ms = new Date(event.end || event.start) - new Date(event.start);
  return { ms: ms > 0 ? ms : 60 * 60 * 1000 };
}

/** { start, end } (ISO UTC) của buổi rơi vào ngày `day`, lúc `time` ms theo đồng hồ `timeZone`. */
export function timesAt(day, time, span, timeZone) {
  const wall = new Date(startOfDay(day).getTime() + time);
  const start = fromWall(wall, timeZone);
  const end = span.days
    ? fromWall(addDays(wall, span.days), timeZone)
    : new Date(start.getTime() + span.ms);
  return { start: start.toISOString(), end: end.toISOString() };
}

function presetToRule(recurrence, start) {
  const rec = recurrence || { preset: "none" };
  if (rec.preset === "custom") {
    return {
      freq: rec.freq || "week",
      interval: Math.max(1, Number(rec.interval) || 1),
      weekdays:
        rec.freq === "week"
          ? rec.weekdays?.length
            ? rec.weekdays
            : [start.getUTCDay()]
          : [],
    };
  }
  if (rec.preset === "daily") return { freq: "day", interval: 1, weekdays: [] };
  if (rec.preset === "weekly") return { freq: "week", interval: 1, weekdays: [start.getUTCDay()] };
  if (rec.preset === "weekdays") return { freq: "week", interval: 1, weekdays: [1, 2, 3, 4, 5] };
  if (rec.preset === "monthly") return { freq: "month", interval: 1, weekdays: [] };
  if (rec.preset === "monthly_last_weekday") {
    return { freq: "month_last", interval: 1, weekdays: [start.getUTCDay()] };
  }
  if (rec.preset === "yearly") return { freq: "year", interval: 1, weekdays: [] };
  return null;
}

function matchesRule(cursor, start, rule) {
  if (startOfDay(cursor) < startOfDay(start)) return false;
  if (rule.freq === "day") {
    const days = Math.round((startOfDay(cursor) - startOfDay(start)) / DAY_MS);
    return days >= 0 && days % rule.interval === 0;
  }
  if (rule.freq === "week") {
    if (!rule.weekdays.includes(cursor.getUTCDay())) return false;
    return weeksBetween(start, cursor) % rule.interval === 0;
  }
  if (rule.freq === "month") {
    if (cursor.getUTCDate() !== start.getUTCDate()) return false;
    return monthDiff(start, cursor) % rule.interval === 0;
  }
  if (rule.freq === "month_last") {
    if (cursor.getUTCDay() !== start.getUTCDay() || !isLastWeekdayOfMonth(cursor)) return false;
    return monthDiff(start, cursor) % rule.interval === 0;
  }
  if (rule.freq === "year") {
    if (cursor.getUTCDate() !== start.getUTCDate() || cursor.getUTCMonth() !== start.getUTCMonth()) {
      return false;
    }
    return (cursor.getUTCFullYear() - start.getUTCFullYear()) % rule.interval === 0;
  }
  return false;
}

/** `startWall`: giờ bắt đầu theo đồng hồ của múi giờ sự kiện. */
export function recurrencePresets(startWall) {
  const start = new Date(startWall || Date.now());
  // Chỉ tiếng Việt viết thường tên thứ khi đứng giữa câu
  const name = t(WEEKDAY_FULL[start.getUTCDay()]);
  const wd = getLocale() === "vi" ? name.toLowerCase() : name;
  const options = [
    { id: "none", label: t("Không lặp lại") },
    { id: "daily", label: t("Hằng ngày") },
    { id: "weekly", label: t("Hằng tuần vào {wd}", { wd }) },
    { id: "monthly", label: t("Hằng tháng vào ngày {getUTCDate}", { getUTCDate: start.getUTCDate() }) },
  ];
  if (isLastWeekdayOfMonth(start)) {
    options.push({
      id: "monthly_last_weekday",
      label: t("Hằng tháng vào {wd} cuối cùng", { wd }),
    });
  }
  options.push(
    {
      id: "yearly",
      label: t("Hằng năm vào ngày {getUTCDate} tháng {value}", { getUTCDate: start.getUTCDate(), value: start.getUTCMonth() + 1 }),
    },
    { id: "weekdays", label: t("Mỗi ngày trong tuần (Thứ Hai đến Thứ Sáu)") },
    { id: "custom", label: t("Tùy chỉnh...") }
  );
  return options;
}

/** "Mỗi N ngày/tuần/tháng/năm": một câu riêng cho từng đơn vị để ngôn ngữ khác chia số ít, số nhiều đúng. */
const CUSTOM_EVERY = {
  day: msg("Mỗi {value} ngày"),
  week: msg("Mỗi {value} tuần"),
  month: msg("Mỗi {value} tháng"),
  year: msg("Mỗi {value} năm"),
};

export function recurrenceLabel(recurrence, startWall) {
  const presets = recurrencePresets(startWall);
  const rec = recurrence || { preset: "none" };
  if (rec.preset === "custom") {
    return t(CUSTOM_EVERY[rec.freq] ?? CUSTOM_EVERY.week, { value: rec.interval || 1 });
  }
  return presets.find((item) => item.id === rec.preset)?.label || t("Không lặp lại");
}

/** Khóa ngày (YYYY-MM-DD) của một wall date, dùng để đánh dấu từng buổi của chuỗi. */
export function dateKey(wall) {
  return new Date(wall).toISOString().slice(0, 10);
}

export function isRepeating(recurrence) {
  return presetToRule(recurrence, new Date()) !== null;
}

/**
 * Duyệt các ngày xảy ra của một chuỗi lặp, từ ngày bắt đầu đến ngày `lastDay` (wall date),
 * kể cả những buổi đã bị loại bằng `exdates`. `visit` trả về false để dừng.
 */
export function forEachSlot(event, lastDay, visit) {
  const start = wallStartOf(event);
  const rec = event.recurrence;
  const rule = presetToRule(rec, start);
  if (!rule) return;

  let end = startOfDay(lastDay);
  if (rec.endType === "until" && rec.until) {
    const until = new Date(`${rec.until}T00:00:00Z`);
    if (until < end) end = until;
  }
  const maxCount = rec.endType === "count" ? Math.max(1, Number(rec.count) || 1) : Infinity;

  let count = 0;
  let cursor = startOfDay(start);
  while (cursor <= end && count < maxCount) {
    if (matchesRule(cursor, start, rule)) {
      count += 1;
      if (visit(cursor) === false) return;
    }
    cursor = addDays(cursor, 1);
  }
}

/** Ngày đầu tiên từ `fromDay` khớp kiểu lặp suy ra từ ngày mẫu `anchor`. */
export function firstDayOfPattern(fromDay, anchor, recurrence) {
  const pattern = new Date(anchor);
  const rule = presetToRule(recurrence, pattern);
  const matches = (day) => {
    if (!rule || rule.freq === "day") return true;
    if (rule.freq === "week") return rule.weekdays.includes(day.getUTCDay());
    if (rule.freq === "month") return day.getUTCDate() === pattern.getUTCDate();
    if (rule.freq === "month_last") {
      return day.getUTCDay() === pattern.getUTCDay() && isLastWeekdayOfMonth(day);
    }
    return day.getUTCDate() === pattern.getUTCDate() && day.getUTCMonth() === pattern.getUTCMonth();
  };

  let cursor = startOfDay(fromDay);
  // 8 năm đủ cho cả trường hợp hằng năm vào ngày 29/2
  for (let i = 0; i < 366 * 8; i += 1) {
    if (matches(cursor)) return cursor;
    cursor = addDays(cursor, 1);
  }
  return startOfDay(anchor);
}

export function expandEvent(event, rangeStart, rangeEnd) {
  const start = new Date(event.start);
  const end = new Date(event.end || event.start);

  if (!isRepeating(event.recurrence)) {
    if (end < rangeStart || start > rangeEnd) return [];
    return [event];
  }

  const span = spanOf(event);
  const time = timeOfDay(wallStartOf(event));
  const excluded = new Set(event.exdates || []);
  const occurrences = [];

  forEachSlot(event, toWall(rangeEnd, event.timeZone), (day) => {
    const slotDate = dateKey(day);
    if (excluded.has(slotDate)) return;
    const times = timesAt(day, time, span, event.timeZone);
    if (new Date(times.end) >= rangeStart && new Date(times.start) <= rangeEnd) {
      occurrences.push({
        ...event,
        id: `${event.id}::${times.start}`,
        sourceId: event.id,
        slotDate,
        ...times,
      });
    }
  });
  return occurrences;
}

export function expandEvents(events, rangeStart, rangeEnd) {
  return events.flatMap((event) => expandEvent(event, rangeStart, rangeEnd));
}
