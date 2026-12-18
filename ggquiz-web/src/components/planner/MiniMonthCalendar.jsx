import { ChevronLeft, ChevronRight } from "lucide-react";
import { dayMarks } from "../../domain/dayMarks";
import { monthCells, monthTitle, sameDay, WEEKDAYS } from "../../utils/calendarGrid";
import { t } from "../../i18n";

/**
 * `month` là tháng đang xem, `selected` là ngày được chọn, `today` là hôm nay ở múi giờ đang xem
 * (cả ba là wall date); `month` và `selected` độc lập.
 * Hôm nay tô đặc, ngày đang chọn (nếu khác hôm nay) tô nhạt; hình ô theo phong cách (styles/planner.css).
 */
function MiniMonthCalendar({ month: shown, selected, today, marks, onSelect, onMonthChange }) {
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
        <p className="font-display text-sm font-bold tracking-wide text-gg-text">
          {monthTitle(month, year)}
        </p>
        <div className="flex">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="p-1 text-gg-muted hover:bg-gg-accent/15 hover:text-gg-accent"
            aria-label={t("Tháng trước")}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="p-1 text-gg-muted hover:bg-gg-accent/15 hover:text-gg-accent"
            aria-label={t("Tháng sau")}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center">
        {WEEKDAYS.map((label) => (
          <div key={label} className="py-0.5 text-[10px] font-semibold text-slate-400">
            {t(label)}
          </div>
        ))}
        {days.map((day) => {
          const outside = day.getUTCMonth() !== month;
          const isToday = sameDay(day, today);
          const isSelected = sameDay(day, selected);
          const mark = outside ? {} : dayMarks(day, marks);
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelect(new Date(day))}
              data-today={isToday || undefined}
              data-selected={(!isToday && isSelected) || undefined}
              data-outside={outside || undefined}
              data-checked={mark.checked || undefined}
              data-birthday={mark.birthday || undefined}
              title={mark.birthday ? t("Sinh nhật của bạn") : mark.flame ? t("Đã luyện hội thoại") : mark.checked ? t("Đã điểm danh") : undefined}
              aria-current={isToday ? "date" : undefined}
              aria-pressed={isSelected}
              className="gg-cal-day h-7 w-7"
            >
              {day.getUTCDate()}
              {mark.flame ? <span className="gg-cal-flame" data-flame aria-hidden="true" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default MiniMonthCalendar;
