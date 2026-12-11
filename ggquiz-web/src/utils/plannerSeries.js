/**
 * Sửa / xóa sự kiện lặp lại theo phạm vi: chỉ buổi này, từ buổi này trở đi, hoặc cả chuỗi.
 *
 * Mô hình lưu (giống EXDATE + RECURRENCE-ID của iCalendar):
 * - Chuỗi gốc là một sự kiện có `recurrence`, kèm `exdates`: các ngày không sinh buổi.
 * - Buổi được sửa riêng là một sự kiện đơn có `seriesId` và `originalDate`
 *   (ngày của buổi đó trong chuỗi, cũng nằm trong `exdates` của chuỗi).
 *
 * Mọi hàm ở đây đều thuần: nhận mảng sự kiện, trả về mảng mới.
 */
import {
  dateKey,
  firstDayOfPattern,
  forEachSlot,
  isRepeating,
  startOfDay,
} from "./plannerRecurrence";

export const SCOPE_THIS = "this";
export const SCOPE_FOLLOWING = "following";
export const SCOPE_ALL = "all";

const DETAIL_FIELDS = ["title", "calendarId", "note", "attachment", "notification"];
// Mốc "đủ xa" để duyệt hết một chuỗi có điểm kết thúc
const FAR_DAYS = 366 * 100;

function dayFromKey(key) {
  return new Date(`${key}T00:00:00`);
}

function addDays(value, n) {
  const d = new Date(value);
  d.setDate(d.getDate() + n);
  return d;
}

function shiftKey(key, n) {
  return dateKey(addDays(dayFromKey(key), n));
}

function minutesOfDay(value) {
  const d = new Date(value);
  return d.getHours() * 60 + d.getMinutes();
}

function minutesBetween(start, end) {
  return Math.round((new Date(end) - new Date(start)) / 60000);
}

function omit(source, ...keys) {
  const copy = { ...source };
  keys.forEach((key) => delete copy[key]);
  return copy;
}

/** Chuỗi so sánh theo nội dung, không phụ thuộc thứ tự khóa của object. */
function signature(value) {
  if (!value || typeof value !== "object") return JSON.stringify(value ?? null);
  return Object.keys(value)
    .sort()
    .map((key) => `${key}:${signature(value[key])}`)
    .join(",");
}

function ruleSignature(recurrence) {
  if (!isRepeating(recurrence)) return "none";
  const parts = [recurrence.preset];
  if (recurrence.preset === "custom") {
    const freq = recurrence.freq || "week";
    parts.push(freq, Number(recurrence.interval) || 1);
    if (freq === "week") parts.push([...(recurrence.weekdays || [])].sort().join(""));
  }
  parts.push(recurrence.endType || "never");
  if (recurrence.endType === "until") parts.push(recurrence.until);
  if (recurrence.endType === "count") parts.push(Number(recurrence.count) || 1);
  return parts.join("|");
}

/** Người dùng đã đổi những gì giữa hai bộ giá trị của form sửa sự kiện. */
export function describeChanges(before, after) {
  const details = {};
  DETAIL_FIELDS.forEach((field) => {
    if (signature(before[field]) !== signature(after[field])) details[field] = after[field];
  });
  if ("calendarId" in details) details.color = after.color;

  return {
    details,
    dayShift: Math.round((startOfDay(after.start) - startOfDay(before.start)) / 86400000),
    startTimeChanged: minutesOfDay(before.start) !== minutesOfDay(after.start),
    durationChanged:
      minutesBetween(before.start, before.end) !== minutesBetween(after.start, after.end),
    allDayChanged: Boolean(before.allDay) !== Boolean(after.allDay),
    ruleChanged: ruleSignature(before.recurrence) !== ruleSignature(after.recurrence),
  };
}

export function hasChanges(changes) {
  return (
    Object.keys(changes.details).length > 0 ||
    changes.dayShift !== 0 ||
    changes.startTimeChanged ||
    changes.durationChanged ||
    changes.allDayChanged ||
    changes.ruleChanged
  );
}

/** "Sự kiện này" không áp dụng được khi người dùng đổi chính quy tắc lặp. */
export function editScopes(changes) {
  return changes.ruleChanged
    ? [SCOPE_FOLLOWING, SCOPE_ALL]
    : [SCOPE_THIS, SCOPE_FOLLOWING, SCOPE_ALL];
}

/**
 * Tìm bản ghi của một buổi đang hiển thị. `series` là null nếu đó là sự kiện đơn;
 * `slot` là ngày của buổi trong chuỗi.
 */
export function resolveOccurrence(events, { eventId, slotDate }) {
  const record = events.find((item) => item.id === eventId);
  if (!record) return null;
  if (record.seriesId) {
    const series = events.find(
      (item) => item.id === record.seriesId && isRepeating(item.recurrence)
    );
    return { record, series: series || null, slot: record.originalDate };
  }
  if (isRepeating(record.recurrence)) {
    return { record, series: record, slot: slotDate || dateKey(record.start) };
  }
  return { record, series: null, slot: null };
}

function firstSlotKey(series) {
  let first = "";
  forEachSlot(series, addDays(series.start, FAR_DAYS), (day) => {
    first = dateKey(day);
    return false;
  });
  return first;
}

function countSlotsBefore(series, slot) {
  let count = 0;
  forEachSlot(series, addDays(dayFromKey(slot), -1), () => {
    count += 1;
  });
  return count;
}

function isSlot(series, key) {
  let found = false;
  forEachSlot(series, dayFromKey(key), (day) => {
    if (dateKey(day) === key) found = true;
  });
  return found;
}

/** Bỏ chuỗi đã hết sạch buổi để hiển thị. */
function pruneSeries(events, series) {
  const rec = series.recurrence;
  const finite = (rec.endType === "until" && rec.until) || rec.endType === "count";
  if (!finite || events.some((item) => item.seriesId === series.id)) return events;

  const excluded = new Set(series.exdates || []);
  let visible = false;
  forEachSlot(series, addDays(series.start, FAR_DAYS), (day) => {
    if (!excluded.has(dateKey(day))) visible = true;
    return !visible;
  });
  return visible ? events : events.filter((item) => item.id !== series.id);
}

/** Cắt chuỗi để buổi cuối cùng nằm trước `slot`. */
function endBefore(series, slot) {
  return {
    ...series,
    recurrence: { ...series.recurrence, endType: "until", until: shiftKey(slot, -1) },
    exdates: (series.exdates || []).filter((key) => key < slot),
  };
}

function withExdate(series, slot) {
  return { ...series, exdates: [...new Set([...(series.exdates || []), slot])] };
}

/** Dời chuỗi sang ngày khác: quy tắc lặp mới và cách đổi ngày của từng buổi. */
function moveRule(recurrence, slot, dayShift) {
  if (!dayShift) return { recurrence, shiftSlot: (key) => key };

  const from = dayFromKey(slot).getDay();
  const to = (((from + dayShift) % 7) + 7) % 7;
  let weekdays = [];
  if (recurrence.preset === "weekdays") weekdays = [1, 2, 3, 4, 5];
  else if (recurrence.preset === "custom" && (recurrence.freq || "week") === "week") {
    weekdays = recurrence.weekdays || [];
  }

  // Lặp nhiều ngày trong tuần: chỉ đổi đúng thứ của buổi vừa sửa
  if (weekdays.length > 1) {
    const next =
      from === to
        ? recurrence
        : {
            ...recurrence,
            preset: "custom",
            freq: "week",
            interval: recurrence.preset === "custom" ? recurrence.interval || 1 : 1,
            weekdays: [...new Set(weekdays.map((day) => (day === from ? to : day)))].sort(),
          };
    return {
      recurrence: next,
      shiftSlot: (key) =>
        dayFromKey(key).getDay() === from ? shiftKey(key, dayShift) : key,
    };
  }

  const next = { ...recurrence };
  if (weekdays.length) next.weekdays = [to];
  if (next.endType === "until" && next.until) next.until = shiftKey(next.until, dayShift);
  return { recurrence: next, shiftSlot: (key) => shiftKey(key, dayShift) };
}

export function deleteOccurrence(events, target, scope) {
  const found = resolveOccurrence(events, target);
  if (!found) return events;
  const { record, series, slot } = found;
  if (!series) return events.filter((item) => item.id !== record.id);

  if (scope === SCOPE_THIS) {
    const updated = withExdate(series, slot);
    const next = events
      .filter((item) => item.id === series.id || item.id !== record.id)
      .map((item) => (item.id === series.id ? updated : item));
    return pruneSeries(next, updated);
  }

  if (scope === SCOPE_FOLLOWING && slot > firstSlotKey(series)) {
    const head = endBefore(series, slot);
    const next = events
      .filter((item) => !(item.seriesId === series.id && item.originalDate >= slot))
      .map((item) => (item.id === series.id ? head : item));
    return pruneSeries(next, head);
  }

  return events.filter((item) => item.id !== series.id && item.seriesId !== series.id);
}

/**
 * @param target  { eventId, slotDate } của buổi đang sửa
 * @param edit    { before, after }: giá trị form trước và sau khi sửa
 * @param scope   SCOPE_THIS | SCOPE_FOLLOWING | SCOPE_ALL (bỏ qua với sự kiện đơn)
 */
export function editOccurrence(events, target, { before, after }, scope, createId) {
  const found = resolveOccurrence(events, target);
  if (!found) return events;
  const { record, series, slot } = found;

  if (!series) {
    const plain = omit(record, "seriesId", "originalDate", "sourceId");
    return events.map((item) => (item.id === record.id ? { ...plain, ...after } : item));
  }

  const values = omit(after, "recurrence");

  if (scope === SCOPE_THIS) {
    if (record.id !== series.id) {
      return events.map((item) => (item.id === record.id ? { ...record, ...values } : item));
    }
    const single = {
      ...omit(series, "exdates", "sourceId"),
      ...values,
      id: createId(),
      recurrence: { preset: "none" },
      seriesId: series.id,
      originalDate: slot,
    };
    return [
      single,
      ...events.map((item) => (item.id === series.id ? withExdate(series, slot) : item)),
    ];
  }

  // "Từ buổi này trở đi" tại buổi đầu tiên chính là "Tất cả"
  const splitting = scope === SCOPE_FOLLOWING && slot > firstSlotKey(series);
  const inScope = (item) =>
    item.seriesId === series.id && (!splitting || item.originalDate >= slot);
  const targetId = splitting ? createId() : series.id;
  // Chuỗi tách ra vẫn nhớ chuỗi gốc để buổi đã nhắc rồi không bị nhắc lại
  const origin = splitting ? { originId: series.originId || series.id } : {};
  const untouched = events.filter((item) => !inScope(item));

  const commit = (nextSeries, exceptions) => {
    if (!splitting) {
      return [
        ...exceptions,
        ...untouched.map((item) => (item.id === series.id ? nextSeries : item)),
      ];
    }
    const head = endBefore(series, slot);
    const rest = untouched.map((item) => (item.id === series.id ? head : item));
    return pruneSeries([nextSeries, ...exceptions, ...rest], head);
  };

  const changes = describeChanges(before, after);

  // Bỏ lặp: cả phạm vi gộp lại thành đúng một sự kiện như trong form
  if (changes.ruleChanged && !isRepeating(after.recurrence)) {
    const single = { ...omit(series, "exdates", "sourceId"), ...after, ...origin, id: targetId };
    return commit(single, []);
  }

  const timeMoved =
    changes.dayShift !== 0 || changes.startTimeChanged || changes.allDayChanged;
  const allDay = changes.allDayChanged ? after.allDay : Boolean(series.allDay);
  const minutes = minutesOfDay(
    changes.startTimeChanged || changes.allDayChanged ? after.start : series.start
  );
  const duration =
    changes.durationChanged || changes.allDayChanged
      ? new Date(after.end) - new Date(after.start)
      : new Date(series.end) - new Date(series.start);
  const timesOn = (day) => {
    const start = startOfDay(day);
    start.setHours(0, minutes, 0, 0);
    return {
      start: start.toISOString(),
      end: new Date(start.getTime() + duration).toISOString(),
    };
  };

  let recurrence = after.recurrence;
  let shiftSlot = (key) => key;
  let startDay;
  if (changes.ruleChanged) {
    startDay = splitting
      ? startOfDay(after.start)
      : firstDayOfPattern(series.start, after.start, recurrence);
  } else {
    ({ recurrence, shiftSlot } = moveRule(series.recurrence, slot, changes.dayShift));
    startDay = dayFromKey(shiftSlot(splitting ? slot : dateKey(series.start)));
    if (splitting && recurrence.endType === "count") {
      const left = Number(recurrence.count) - countSlotsBefore(series, slot);
      recurrence = { ...recurrence, count: Math.max(1, left) };
    }
  }

  const nextSeries = {
    ...omit(series, "sourceId", "exdates"),
    ...changes.details,
    ...timesOn(startDay),
    ...origin,
    id: targetId,
    allDay,
    recurrence,
  };

  // Đổi quy tắc lặp: chỉ giữ ngoại lệ còn khớp, riêng buổi đang sửa do chuỗi mới thể hiện
  const editedId = record.id === series.id ? null : record.id;
  const keepSlot = (key) => !changes.ruleChanged || isSlot(nextSeries, key);

  nextSeries.exdates = (series.exdates || [])
    .filter((key) => !splitting || key >= slot)
    .filter((key) => !(changes.ruleChanged && editedId && key === slot))
    .map(shiftSlot)
    .filter(keepSlot);

  const exceptions = events
    .filter(inScope)
    .filter((item) => !(changes.ruleChanged && item.id === editedId))
    .map((item) => ({ ...item, originalDate: shiftSlot(item.originalDate) }))
    .filter((item) => keepSlot(item.originalDate))
    .map((item) => {
      const next = { ...item, ...changes.details, ...origin, seriesId: targetId };
      if (item.id === editedId) return { ...next, ...values };
      if (timeMoved) return { ...next, ...timesOn(dayFromKey(item.originalDate)), allDay };
      if (changes.durationChanged) {
        const end = new Date(new Date(item.start).getTime() + duration).toISOString();
        return { ...next, end };
      }
      return next;
    });

  return commit(nextSeries, exceptions);
}
