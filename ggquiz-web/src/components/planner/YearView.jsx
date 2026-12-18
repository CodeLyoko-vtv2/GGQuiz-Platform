import { useMemo } from "react";
import { dayMarks } from "../../domain/dayMarks";
import { monthCells, monthTitle, sameDay, WEEKDAYS } from "../../utils/calendarGrid";
import { addDays, dateKey, startOfDay } from "../../utils/plannerRecurrence";
import { occurrencesInView, toDisplay } from "../../utils/plannerDisplay";
import { t } from "../../i18n";

/** Gom sự kiện của cả năm theo từng ngày: ngày -> { count, colors }. */
function markDays(events, year, colorOf, timeZone) {
  const marks = new Map();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59));

  occurrencesInView(events, yearStart, yearEnd).forEach((occurrence) => {
    const event = toDisplay(occurrence, timeZone);
    const start = new Date(event.start);
    const end = new Date(event.end);
    // Khoảng duyệt rộng hơn năm đang xem nên phải bỏ buổi nằm hẳn ngoài năm
    if (start > yearEnd || (start < yearStart && end <= yearStart)) return;
    let day = start < yearStart ? yearStart : startOfDay(start);

    // Giờ kết thúc không tính: sự kiện kết thúc đúng 0 giờ không sang ngày mới
    do {
      const key = dateKey(day);
      const mark = marks.get(key) || { count: 0, colors: new Set() };
      mark.count += 1;
      mark.colors.add(colorOf(event.calendarId));
      marks.set(key, mark);
      day = addDays(day, 1);
    } while (day < end && day <= yearEnd);
  });

  return marks;
}

function YearView({ year, selected, today, timeZone, events, colorOf, marks: days, onSelectDay }) {
  const marks = useMemo(
    () => markDays(events, year, colorOf, timeZone),
    [events, year, colorOf, timeZone]
  );

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-6 gap-y-5">
      {Array.from({ length: 12 }, (_, month) => (
        <div key={month} data-month={month + 1}>
          <h2 className="mb-1 px-1 text-sm font-bold text-gray-900">
            {monthTitle(month)}
          </h2>
          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((label) => (
              <div key={label} className="py-0.5 text-[10px] font-semibold text-slate-400">
                {t(label)}
              </div>
            ))}
            {monthCells(year, month).map((day) => {
              // Ngày thừa của tháng khác chỉ hiện mờ, không đánh dấu lặp lại
              const outside = day.getUTCMonth() !== month;
              const isToday = !outside && sameDay(day, today);
              const isSelected = !outside && sameDay(day, selected);
              const mark = outside ? null : marks.get(dateKey(day));
              const special = outside ? {} : dayMarks(day, days);
              const label = `${day.getUTCDate()}/${day.getUTCMonth() + 1}/${day.getUTCFullYear()}`;
              return (
                <button
                  key={dateKey(day)}
                  type="button"
                  onClick={() => onSelectDay(day)}
                  title={mark ? t("{label} · {count} sự kiện", { label, count: mark.count }) : label}
                  aria-current={isToday ? "date" : undefined}
                  data-today={isToday || undefined}
                  data-selected={(!isToday && isSelected) || undefined}
                  data-outside={outside || undefined}
                  data-marked={Boolean(mark) || undefined}
                  data-checked={special.checked || undefined}
                  data-birthday={special.birthday || undefined}
                  className="gg-cal-day h-8 w-8"
                >
                  {day.getUTCDate()}
                  {special.flame ? <span className="gg-cal-flame" data-flame aria-hidden="true" /> : null}
                  {mark ? (
                    <span className="absolute bottom-0.5 left-1/2 flex -translate-x-1/2 gap-0.5">
                      {[...mark.colors].slice(0, 3).map((color) => (
                        <span
                          key={color}
                          data-event-dot
                          className="h-1 w-1 rotate-45"
                          style={{ backgroundColor: isToday ? "var(--gg-on-accent)" : color }}
                        />
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export default YearView;
