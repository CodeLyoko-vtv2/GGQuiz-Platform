import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthCells, sameDay, WEEKDAYS } from "../../utils/calendarGrid";

/**
 * `month` là tháng đang xem, `selected` là ngày được chọn, `today` là hôm nay ở múi giờ đang xem
 * (cả ba là wall date); `month` và `selected` độc lập.
 * Hôm nay tô xanh đậm, ngày đang chọn (nếu khác hôm nay) tô xanh nhạt.
 */
function MiniMonthCalendar({ month: shown, selected, today, onSelect, onMonthChange }) {
  const year = shown.getUTCFullYear();
  const month = shown.getUTCMonth();
  const cells = monthCells(year, month);
  const trailingEmpty = cells.slice(35).every((d) => d.getUTCMonth() !== month);
  const days = trailingEmpty ? cells.slice(0, 35) : cells;

  const shiftMonth = (delta) => {
    onMonthChange(new Date(Date.UTC(year, month + delta, 1)));
  };
  return (
    <div className="gg-mini-cal px-1 py-1">
      <div className="mb-1 flex items-center justify-between px-1">
        <p className="text-[13px] font-semibold text-slate-800">
          Tháng {month + 1}, {year}
        </p>
        <div className="flex">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Tháng trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Tháng sau"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((label) => (
          <div key={label} className="py-0.5 text-[10px] font-semibold text-slate-400">
            {label}
          </div>
        ))}
        {days.map((day) => {
          const outside = day.getUTCMonth() !== month;
          const isToday = sameDay(day, today);
          const isSelected = sameDay(day, selected);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelect(new Date(day))}
              className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[12px] transition ${
                isToday
                  ? "bg-blue-600 font-bold text-white"
                  : isSelected
                    ? "bg-blue-100 font-bold text-blue-700"
                    : outside
                      ? "text-slate-300 hover:bg-slate-100"
                      : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {day.getUTCDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default MiniMonthCalendar;
