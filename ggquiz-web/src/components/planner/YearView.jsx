import { useMemo } from "react";
import { monthCells, sameDay, WEEKDAYS } from "../../utils/calendarGrid";
import { expandEvents } from "../../utils/plannerRecurrence";

/** Gom sự kiện của cả năm theo từng ngày: ngày -> { count, colors }. */
function markDays(events, year, colorOf) {
  const marks = new Map();
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31, 23, 59, 59);

  expandEvents(events, yearStart, yearEnd).forEach((event) => {
    const start = new Date(event.start);
    const end = new Date(event.end || event.start);
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    if (day < yearStart) day.setTime(yearStart.getTime());

    // Giờ kết thúc không tính: sự kiện kết thúc đúng 0 giờ không sang ngày mới
    do {
      const key = day.toDateString();
      const mark = marks.get(key) || { count: 0, colors: new Set() };
      mark.count += 1;
      mark.colors.add(colorOf(event.calendarId));
      marks.set(key, mark);
      day.setDate(day.getDate() + 1);
    } while (day < end && day <= yearEnd);
  });

  return marks;
}

function YearView({ year, selected, events, colorOf, onSelectDay }) {
  const today = new Date();
  const marks = useMemo(
    () => markDays(events, year, colorOf),
    [events, year, colorOf]
  );

  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-x-6 gap-y-5">
      {Array.from({ length: 12 }, (_, month) => (
        <div key={month} data-month={month + 1}>
          <h2 className="mb-1 px-1 text-sm font-bold text-gray-900">
            Tháng {month + 1}
          </h2>
          <div className="grid grid-cols-7 text-center">
            {WEEKDAYS.map((label) => (
              <div key={label} className="py-0.5 text-[10px] font-semibold text-slate-400">
                {label}
              </div>
            ))}
            {monthCells(year, month).map((day) => {
              // Ngày thừa của tháng khác chỉ hiện mờ, không đánh dấu lặp lại
              const outside = day.getMonth() !== month;
              const isToday = !outside && sameDay(day, today);
              const isSelected = !outside && sameDay(day, selected);
              const mark = outside ? null : marks.get(day.toDateString());
              const label = `${day.getDate()}/${day.getMonth() + 1}/${day.getFullYear()}`;
              return (
                <button
                  key={day.toDateString()}
                  type="button"
                  onClick={() => onSelectDay(day)}
                  title={mark ? `${label} · ${mark.count} sự kiện` : label}
                  aria-current={isToday ? "date" : undefined}
                  className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-full text-[12px] transition ${
                    isToday
                      ? "bg-blue-600 font-bold text-white"
                      : isSelected
                        ? "bg-blue-100 font-bold text-blue-700"
                        : outside
                          ? "text-slate-300 hover:bg-slate-100 dark:opacity-35"
                          : mark
                            ? "bg-slate-100 font-bold text-slate-900 hover:bg-slate-200"
                            : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {day.getDate()}
                  {mark ? (
                    <span className="absolute bottom-0.5 left-1/2 flex -translate-x-1/2 gap-0.5">
                      {[...mark.colors].slice(0, 3).map((color) => (
                        <span
                          key={color}
                          data-event-dot
                          className="h-1 w-1 rounded-full"
                          style={{ backgroundColor: isToday ? "#fff" : color }}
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
