// Lịch chuyên cần một tháng: ngày có học hoặc điểm danh mang ngọn lửa; rê chuột, bấm hay dùng bàn
// phím vào một ngày để xem ngày đó làm gì.
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GiFlame } from "react-icons/gi";
import { getStudyCalendar } from "../../api/achievementApi";
import { getApiErrorMessage } from "../../api/client";
import { activeTimeZone } from "../../utils/timeZonePreference";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const KIND_LABELS = {
  get set() { return t("Học bộ thẻ"); },
  get practice() { return t("Luyện bí kíp"); },
  get live() { return t("Thi trong phòng thi"); },
  get book() { return t("Đọc sách điện tử"); },
  get stage() { return t("Chinh phục hành trang"); },
  get roleplay() { return t("Luyện hội thoại"); },
};

/** "YYYY-MM-DD" của hôm nay theo múi giờ đang dùng. */
const todayKey = () => new Intl.DateTimeFormat("en-CA", { timeZone: activeTimeZone() }).format(new Date());

const shiftMonth = (month, delta) => {
  const [year, value] = month.split("-").map(Number);
  return new Date(Date.UTC(year, value - 1 + delta, 1)).toISOString().slice(0, 7);
};

const dateOf = (key) => new Date(`${key}T00:00:00Z`);
const format = (date, options) => date.toLocaleDateString(intlLocale(), { timeZone: "UTC", ...options });

function StudyCalendar({ username }) {
  const [month, setMonth] = useState(() => todayKey().slice(0, 7));
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState(null);
  const today = todayKey();

  useEffect(() => {
    let cancelled = false;
    getStudyCalendar(username, month)
      .then((data) => {
        if (cancelled) return;
        setLoaded(data);
        setError("");
      })
      .catch((err) => !cancelled && setError(getApiErrorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [username, month]);

  const days = loaded?.month === month ? loaded.days : null;
  const cells = useMemo(() => {
    const first = dateOf(`${month}-01`);
    // Tuần bắt đầu từ thứ Hai
    const blanks = (first.getUTCDay() + 6) % 7;
    const total = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    return [
      ...Array.from({ length: blanks }, () => null),
      ...Array.from({ length: total }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
    ];
  }, [month]);
  // 2024-01-01 là thứ Hai
  const weekdays = Array.from({ length: 7 }, (_, i) => format(new Date(Date.UTC(2024, 0, 1 + i)), { weekday: "narrow" }));

  const studied = Object.keys(days || {}).length;
  const shown = picked?.startsWith(month) ? picked : null;
  const detail = shown && days?.[shown];

  const move = (delta) => {
    setPicked(null);
    setMonth((current) => shiftMonth(current, delta));
  };

  return (
    <div className="gg-studycal">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="gg-tool h-8 w-8" onClick={() => move(-1)} aria-label={t("Tháng trước")}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-sm font-bold text-gg-text first-letter:uppercase" aria-live="polite">
          {format(dateOf(`${month}-01`), { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          className="gg-tool h-8 w-8"
          onClick={() => move(1)}
          disabled={month >= today.slice(0, 7)}
          aria-label={t("Tháng sau")}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="gg-studycal__grid">
        {weekdays.map((name, index) => (
          <span key={index} className="gg-studycal__weekday">
            {name}
          </span>
        ))}
        {cells.map((key, index) => {
          if (!key) return <span key={`blank-${index}`} />;
          const info = days?.[key];
          return (
            <button
              key={key}
              type="button"
              className="gg-studycal__day"
              data-active={info ? "" : undefined}
              data-today={key === today || undefined}
              aria-pressed={key === shown}
              aria-label={`${format(dateOf(key), { day: "numeric", month: "long" })}${info ? ` · ${t("Có học")}` : ""}`}
              onMouseEnter={() => setPicked(key)}
              onFocus={() => setPicked(key)}
              onClick={() => setPicked(key)}
            >
              {info ? <GiFlame className="gg-studycal__flame" /> : null}
              <span>{Number(key.slice(8))}</span>
            </button>
          );
        })}
      </div>

      <div className="gg-studycal__detail">
        {error ? (
          <p className="text-gg-danger-text">{error}</p>
        ) : !days ? (
          <ThematicLoader size="inline" />
        ) : shown ? (
          <>
            <p className="font-bold text-gg-text">{format(dateOf(shown), { weekday: "long", day: "numeric", month: "long" })}</p>
            {detail ? (
              <ul className="mt-1 space-y-0.5">
                {detail.checkedIn ? <li>{t("Đã điểm danh")}</li> : null}
                {detail.items.map((item, index) => (
                  <li key={index} className="[overflow-wrap:anywhere]">
                    {KIND_LABELS[item.kind]}
                    {item.title ? `: ${item.title}` : ""}
                    {item.count > 1 ? ` (×${item.count})` : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1">{t("Không có hoạt động học tập.")}</p>
            )}
          </>
        ) : (
          <p>{t("{count} ngày có hoạt động trong tháng. Chọn một ngày để xem chi tiết.", { count: studied })}</p>
        )}
      </div>
    </div>
  );
}

export default StudyCalendar;
