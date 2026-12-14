import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { CALENDAR_LOCALES } from "../utils/fullCalendarLocales";
import { ChevronLeft, ChevronRight, Plus, Settings } from "lucide-react";
import ConfirmDeleteModal from "../components/ConfirmDeleteModal";
import EventDetailPopover from "../components/planner/EventDetailPopover";
import EventEditorModal from "../components/planner/EventEditorModal";
import MiniMonthCalendar from "../components/planner/MiniMonthCalendar";
import CheckInPanel from "../components/planner/CheckInPanel";
import { dayClassNames } from "../domain/dayMarks";
import { useUserSettings } from "../context/UserSettingsContext";
import useEconomy from "../hooks/useEconomy";
import PlannerEventCard from "../components/planner/PlannerEventCard";
import useHoverDetail, { anchorOf } from "../components/planner/useHoverDetail";
import RecurrenceScopeModal from "../components/planner/RecurrenceScopeModal";
import ViewDropdown from "../components/planner/ViewDropdown";
import YearView from "../components/planner/YearView";
import useTimeZone from "../hooks/useTimeZone";
import { occurrencesInView, toDisplay } from "../utils/plannerDisplay";
import { MIN_EVENT_HEIGHT, layoutTimedEvents } from "../utils/plannerLayout";
import { addDays, recurrenceLabel } from "../utils/plannerRecurrence";
import { activeTimeZone } from "../utils/timeZonePreference";
import { DAY_MS, fromWall, toWall } from "../utils/zonedTime";
import {
  SCOPE_ALL,
  SCOPE_FOLLOWING,
  SCOPE_THIS,
  deleteOccurrence,
  describeChanges,
  editOccurrence,
  editScopes,
  hasChanges,
  resolveOccurrence,
} from "../utils/plannerSeries";
import {
  defaultCalendarName,
  defaultNotification,
  calendarName,
  emptyRecurrence,
  loadPlannerState,
  newEventId,
  updatePlannerState,
} from "../utils/plannerStore";
import { getLocale, msg, t } from "../i18n";
import { monthTitle } from "../utils/calendarGrid";
import { readableTextOn } from "../utils/readableText";

const EDIT_SERIES_TITLE = msg("Chỉnh sửa sự kiện lặp lại");

const VIEW_OPTIONS = [
  { id: "timeGridDay", get label() { return t("Ngày"); } },
  { id: "timeGridWeek", get label() { return t("Tuần"); } },
  { id: "dayGridMonth", get label() { return t("Tháng"); } },
  { id: "year", get label() { return t("Năm"); } },
];

function formatMonthTitle(date) {
  if (!date) return "";
  return monthTitle(date.getUTCMonth(), date.getUTCFullYear());
}

const HOUR_MS = 60 * 60 * 1000;

/** Giờ đồng hồ hiện tại ở múi giờ đang xem (wall date, xem utils/zonedTime). */
const wallNow = (timeZone) => toWall(new Date(), timeZone);

function calendarColor(state, calendarId) {
  return state.calendars.find((item) => item.id === calendarId)?.color || "#039BE5";
}

/** Tham chiếu tới bản ghi của một buổi đang hiển thị (buổi của chuỗi lặp có `slotDate`). */
function targetOf(occurrence) {
  return {
    eventId: occurrence.slotDate ? occurrence.sourceId : occurrence.id,
    slotDate: occurrence.slotDate,
  };
}

// Các tài liệu gửi sang Thời khóa biểu qua "Thêm vào lịch" (?<loại>=<id>&title=)
const CALENDAR_SOURCES = [
  { param: "studySet", path: "/set", get prefix() { return t("Học "); }, get fallback() {
return t("Bộ thẻ bài ma thuật");
} },
  { param: "exam", path: "/exams", get prefix() { return t("Làm bài: "); }, get fallback() {
return t("Bí kíp");
} },
  { param: "shelf", path: "/curriculum/shelves", get prefix() { return t("Đọc sách ở kệ: "); }, get fallback() {
return t("Kệ sách");
} },
  { param: "book", path: "/curriculum", get prefix() { return t("Đọc sách: "); }, get fallback() {
return t("Sách điện tử");
} },
  { param: "backpack", path: "/folder", get prefix() { return t("Chinh phục: "); }, get fallback() {
return t("Hành trang");
} },
];

/** Sự kiện điền sẵn khi mở từ "Thêm vào lịch" của một học liệu. */
function linkedDraft(params) {
  const source = CALENDAR_SOURCES.find((item) => /^\d+$/.test(params.get(item.param) || ""));
  if (!source) return null;

  const id = params.get(source.param);
  const name = params.get("title")?.trim() || source.fallback;
  const { calendars } = loadPlannerState();
  const calendar = calendars.find((item) => item.isDefault) || calendars[0];
  const timeZone = activeTimeZone();
  const nextHour = wallNow(timeZone);
  nextHour.setUTCHours(nextHour.getUTCHours() + 1, 0, 0, 0);
  const start = fromWall(nextHour, timeZone);
  const end = new Date(start.getTime() + HOUR_MS);

  return {
    id: null,
    title: `${source.prefix}${name}`,
    start: start.toISOString(),
    end: end.toISOString(),
    allDay: false,
    timeZone,
    calendarId: calendar?.id,
    note: "",
    attachment: {
      type: "link",
      url: `${window.location.origin}${source.path}/${id}`,
      title: name,
    },
    recurrence: emptyRecurrence(),
    notification: defaultNotification(),
  };
}

function StudyPlanner() {
  const navigate = useNavigate();
  const calendarRef = useRef(null);
  const layoutRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { timeZone } = useTimeZone();
  const { user } = useUserSettings();
  const economy = useEconomy();
  const checkedDays = economy.data?.checkIn.days;
  const flameDays = economy.data?.checkIn.flames;
  // Ngày đã điểm danh, ngày đã luyện hội thoại và sinh nhật để đánh dấu lên mọi kiểu lịch
  const marks = useMemo(
    () => ({ checked: new Set(checkedDays), flames: new Set(flameDays), birthday: user?.dateOfBirth || "" }),
    [checkedDays, flameDays, user?.dateOfBirth]
  );
  const [state, setState] = useState(() => loadPlannerState());
  const [currentView, setCurrentView] = useState("timeGridWeek");
  // currentDate: kỳ đang xem ở lịch chính; miniMonth: tháng đang lật ở lịch nhỏ;
  // selectedDate: ngày đang chọn, chỉ đổi khi người dùng tự chọn ngày (hoặc bấm "Hôm nay")
  // Cả ba là wall date theo múi giờ đang xem
  const [currentDate, setCurrentDate] = useState(() => wallNow(activeTimeZone()));
  const [miniMonth, setMiniMonth] = useState(() => wallNow(activeTimeZone()));
  const [selectedDate, setSelectedDate] = useState(() => wallNow(activeTimeZone()));
  const [enabled, setEnabled] = useState(() =>
    Object.fromEntries(loadPlannerState().calendars.map((c) => [c.id, true]))
  );
  const [modal, setModal] = useState(() => linkedDraft(searchParams));
  const [detail, setDetail] = useState(null); // khung chi tiết: { id, anchor, hover }
  const hover = useHoverDetail(detail, setDetail);
  const { dismiss: dismissHover } = hover;
  const [scopeRequest, setScopeRequest] = useState(null); // hỏi phạm vi chuỗi lặp
  const [deleteRequest, setDeleteRequest] = useState(null); // xác nhận xóa sự kiện đơn
  const skipSelectRef = useRef(false);
  const [range, setRange] = useState(() => {
    const now = wallNow(activeTimeZone());
    return { start: addDays(now, -7), end: addDays(now, 21) };
  });

  useEffect(() => {
    const sync = () => {
      const next = loadPlannerState();
      setState(next);
      setEnabled((prev) => {
        const merged = { ...prev };
        next.calendars.forEach((cal) => {
          if (merged[cal.id] === undefined) merged[cal.id] = true;
        });
        return merged;
      });
    };
    window.addEventListener("ggquiz:planner-changed", sync);
    // "storage": lịch được lưu ở một tab khác
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("ggquiz:planner-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Đã dùng xong tham số thì bỏ khỏi URL để tải lại trang không bật lại popup
  useEffect(() => {
    if (CALENDAR_SOURCES.some((item) => searchParams.has(item.param))) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const enabledEvents = useMemo(
    () => state.events.filter((item) => enabled[item.calendarId] !== false),
    [state, enabled]
  );
  const colorOf = useCallback((id) => calendarColor(state, id), [state]);

  // Mốc UTC để sửa / xóa; bản giờ hiển thị chỉ dùng cho giao diện
  const occurrences = useMemo(
    () => occurrencesInView(enabledEvents, range.start, range.end),
    [enabledEvents, range]
  );

  const visibleEvents = useMemo(() => {
    const shown = occurrences.map((item) => toDisplay(item, timeZone));
    const layouts = layoutTimedEvents(shown);
    return shown.map((item) => ({
      id: item.id,
      title: item.title,
      start: item.start,
      end: item.end,
      allDay: Boolean(item.allDay),
      extendedProps: {
        color: calendarColor(state, item.calendarId),
        attachment: item.attachment || null,
        layout: layouts[item.id] || null,
      },
    }));
  }, [state, occurrences, timeZone]);

  const findOccurrence = (id) => occurrences.find((item) => item.id === id);

  const getApi = () => calendarRef.current?.getApi?.();

  // FullCalendar chỉ đo lại khi cửa sổ đổi cỡ; mở/đóng Trợ thủ linh thú hay thu gọn menu chỉ đổi
  // bề ngang vùng chứa nên phải tự báo cho lịch tính lại các cột.
  useEffect(() => {
    const el = layoutRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => calendarRef.current?.getApi?.()?.updateSize());
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  const isYearView = currentView === "year";

  const showDate = (date) => {
    setCurrentDate(date);
    setMiniMonth(date);
    getApi()?.gotoDate(date);
  };

  const selectDate = (date) => {
    setSelectedDate(date);
    showDate(date);
  };

  const goToday = () => selectDate(wallNow(timeZone));

  const shiftPeriod = (delta) => {
    if (isYearView) {
      const next = new Date(currentDate);
      next.setUTCFullYear(next.getUTCFullYear() + delta);
      showDate(next);
    } else if (delta < 0) {
      getApi()?.prev();
    } else {
      getApi()?.next();
    }
  };
  const goPrev = () => shiftPeriod(-1);
  const goNext = () => shiftPeriod(1);

  // Chế độ Năm không dùng FullCalendar; khi quay lại, lịch được dựng ở currentDate
  const changeView = (view) => {
    setDetail(null);
    setCurrentView(view);
    if (view !== "year") getApi()?.changeView(view);
  };

  // Bấm một ngày trong lịch năm: mở chế độ Ngày đúng ngày đó
  const openDay = (date) => {
    setSelectedDate(date);
    setCurrentDate(date);
    setMiniMonth(date);
    setCurrentView("timeGridDay");
    // Đang ở chế độ Năm thì chưa có FullCalendar; nó sẽ dựng theo state ở trên
    getApi()?.changeView("timeGridDay", date);
  };

  const openCreateAt = (startWall, endWall, allDay = false) => {
    const calendar =
      state.calendars.find((item) => item.isDefault) || state.calendars[0];
    setModal({
      id: null,
      title: "",
      start: fromWall(startWall, timeZone).toISOString(),
      end: fromWall(endWall, timeZone).toISOString(),
      allDay,
      timeZone,
      calendarId: calendar?.id,
      note: "",
      attachment: null,
      recurrence: emptyRecurrence(),
      notification: defaultNotification(),
    });
  };

  // Form sửa hiện đúng ngày giờ của buổi vừa bấm, không phải buổi đầu của chuỗi
  const openEdit = (occurrence) => {
    const found = resolveOccurrence(state.events, targetOf(occurrence));
    if (!found) return;
    const { record, series } = found;
    setDetail(null);
    setModal({
      id: record.id,
      slotDate: occurrence.slotDate,
      title: occurrence.title,
      start: occurrence.start,
      end: occurrence.end,
      allDay: Boolean(occurrence.allDay),
      timeZone: occurrence.timeZone,
      calendarId: occurrence.calendarId,
      note: occurrence.note,
      attachment: occurrence.attachment,
      notification: occurrence.notification,
      recurrence: (series || record).recurrence,
    });
  };

  const applyEdit = (target, edit, scope) => {
    updatePlannerState((prev) => ({
      ...prev,
      events: editOccurrence(prev.events, target, edit, scope, newEventId),
    }));
  };

  const saveEvent = (after, before) => {
    if (!modal.id) {
      updatePlannerState((prev) => ({
        ...prev,
        events: [{ ...after, id: newEventId() }, ...prev.events],
      }));
      setModal(null);
      // Chuyển lịch tới ngày của sự kiện mới để thấy ngay, kể cả khi ở tuần khác
      showDate(new Date(toDisplay(after, timeZone).start));
      toast.success(t("Đã tạo sự kiện"));
      return;
    }

    const target = { eventId: modal.id, slotDate: modal.slotDate };
    const found = resolveOccurrence(loadPlannerState().events, target);
    if (!found) {
      setModal(null);
      toast.error(t("Sự kiện này không còn tồn tại."));
      return;
    }

    const finish = (scope) => {
      applyEdit(target, { before, after }, scope);
      setModal(null);
      toast.success(t("Đã cập nhật sự kiện"));
    };
    if (!found.series) {
      finish();
      return;
    }

    const changes = describeChanges(before, after, found.series.timeZone);
    if (!hasChanges(changes)) {
      setModal(null);
      return;
    }
    // Bấm Hủy ở hộp thoại này thì quay lại form đang sửa
    setScopeRequest({
      title: t(EDIT_SERIES_TITLE),
      scopes: editScopes(changes),
      onConfirm: finish,
    });
  };

  const requestDelete = (target, title) => {
    const found = resolveOccurrence(loadPlannerState().events, target);
    if (!found) return;

    const remove = (scope) => {
      updatePlannerState((prev) => ({
        ...prev,
        events: deleteOccurrence(prev.events, target, scope),
      }));
      setDeleteRequest(null);
      setDetail(null);
      setModal(null);
      toast.success(t("Đã xóa sự kiện"));
    };

    if (found.series) {
      setScopeRequest({
        title: t("Xóa sự kiện lặp lại"),
        scopes: [SCOPE_THIS, SCOPE_FOLLOWING, SCOPE_ALL],
        onConfirm: remove,
      });
    } else {
      setDeleteRequest({ title, onConfirm: () => remove() });
    }
  };

  const closeDetail = useCallback((outsideEvent) => {
    dismissHover();
    setDetail(null);
    // Chạm vào lưới lịch chỉ để đóng khung thì không mở luôn cửa sổ tạo sự kiện.
    // Dùng chuột thì khung đã tự đóng khi rê ra ngoài, nên cú bấm vẫn tạo sự kiện như thường.
    if (
      outsideEvent?.pointerType !== "mouse" &&
      outsideEvent?.target?.closest?.(".gg-planner-calendar")
    ) {
      skipSelectRef.current = true;
      // Vuốt cuộn trên màn cảm ứng kết thúc bằng pointercancel chứ không phải pointerup
      const release = () => {
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
        setTimeout(() => (skipSelectRef.current = false), 0);
      };
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
    }
  }, [dismissHover]);

  const startStudy = useCallback(
    (attachment, event) => {
      event?.preventDefault?.();
      event?.stopPropagation?.();
      if (!attachment) return;
      if (attachment.type === "link" && attachment.url) {
        window.open(attachment.url, "_blank", "noopener,noreferrer");
        return;
      }
      if (attachment.type === "exam") {
        navigate(`/exams/${attachment.id}`);
        return;
      }
      toast.success(t("Mở bộ thẻ: {title}", { title: attachment.title }));
      navigate("/inventory");
    },
    [navigate]
  );

  const renderEventContent = useCallback(
    (arg) => <PlannerEventCard arg={arg} onStart={startStudy} />,
    [startStudy]
  );

  // Kéo thả / co giãn trên lịch; chuỗi lặp cũng hỏi phạm vi như khi sửa bằng form
  const moveEvent = (info) => {
    // Có thể còn một khung đang hẹn mở: bỏ để nó không hiện sau hộp thoại phạm vi
    hover.cancel();
    const occurrence = findOccurrence(info.event.id);
    const target = occurrence && targetOf(occurrence);
    const found = target && resolveOccurrence(loadPlannerState().events, target);
    if (!found) {
      info.revert();
      return;
    }

    const { start, allDay } = info.event;
    // Kéo giữa hàng "Cả ngày" và lưới giờ thì FullCalendar không có mốc kết thúc
    const end = info.event.end || new Date(start.getTime() + (allDay ? DAY_MS : HOUR_MS));
    // Lịch trả về giờ hiển thị: ngày cả ngày thuộc múi giờ sự kiện, giờ cụ thể thuộc múi đang xem
    const zone = allDay ? occurrence.timeZone : timeZone;
    const before = {
      title: occurrence.title,
      start: occurrence.start,
      end: occurrence.end,
      allDay: Boolean(occurrence.allDay),
      calendarId: occurrence.calendarId,
      color: occurrence.color,
      note: occurrence.note,
      attachment: occurrence.attachment,
      notification: occurrence.notification,
      recurrence: (found.series || found.record).recurrence,
    };
    const after = {
      ...before,
      start: fromWall(start, zone, occurrence.start).toISOString(),
      end: fromWall(end, zone, occurrence.end).toISOString(),
      allDay,
    };

    if (!found.series) {
      applyEdit(target, { before, after });
      return;
    }
    setScopeRequest({
      title: t(EDIT_SERIES_TITLE),
      scopes: editScopes(describeChanges(before, after, found.series.timeZone)),
      onConfirm: (scope) => {
        applyEdit(target, { before, after }, scope);
        toast.success(t("Đã cập nhật sự kiện"));
      },
      onCancel: info.revert,
    });
  };

  const detailOccurrence = detail ? findOccurrence(detail.id) : null;
  const detailSeries =
    detailOccurrence &&
    resolveOccurrence(state.events, targetOf(detailOccurrence))?.series;
  const detailCalendar =
    detailOccurrence &&
    state.calendars.find((item) => item.id === detailOccurrence.calendarId);
  const recurrenceText = detailSeries
    ? recurrenceLabel(detailSeries.recurrence, toWall(detailSeries.start, detailSeries.timeZone)) +
      (detailSeries.timeZone === timeZone ? "" : t(" · theo giờ {timeZone}", { timeZone: detailSeries.timeZone }))
    : "";
  const today = wallNow(timeZone);
  // Ẩn khung chi tiết khi một hộp thoại khác đang mở
  const showDetail = detailOccurrence && !modal && !scopeRequest && !deleteRequest;

  const cancelScope = () => {
    scopeRequest.onCancel?.();
    setScopeRequest(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-3 py-4 text-gg-text sm:px-6">
      <div ref={layoutRef} className="mx-auto flex max-w-[1400px] flex-col gap-4 lg:flex-row">
        <aside className="w-full shrink-0 space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:w-[220px] lg:max-w-[220px] lg:self-start lg:overflow-y-auto lg:pb-1">
          <button
            type="button"
            onClick={() => {
              const start = wallNow(timeZone);
              start.setUTCMinutes(0, 0, 0);
              openCreateAt(start, new Date(start.getTime() + HOUR_MS));
            }}
            className="gg-btn-primary w-full px-4 py-2.5 text-sm"
          >
            <Plus className="h-4 w-4" />
            {t("Tạo sự kiện")}
          </button>

          <div className="gg-planner-panel px-2 py-1.5">
            {/* Giữ nguyên chế độ xem, chỉ chuyển tới kỳ chứa ngày vừa bấm */}
            <MiniMonthCalendar
              month={miniMonth}
              selected={selectedDate}
              today={today}
              marks={marks}
              onSelect={selectDate}
              onMonthChange={setMiniMonth}
            />
          </div>

          <CheckInPanel economy={economy} />

          <div className="gg-planner-panel p-3">
            <p className="mb-2 font-display text-xs font-bold tracking-[0.12em] text-gg-muted uppercase">
              {t("Lịch của tôi")}
            </p>
            <ul className="space-y-1">
              {state.calendars.map((cal) => (
                <li key={cal.id}>
                  <label
                    className="group relative flex cursor-pointer items-center gap-2 px-1.5 py-1 text-[13px] font-medium text-gg-text hover:bg-gg-accent/10"
                    title={cal.description?.trim() || undefined}
                  >
                    <input
                      type="checkbox"
                      checked={enabled[cal.id] !== false}
                      onChange={(e) =>
                        setEnabled((prev) => ({ ...prev, [cal.id]: e.target.checked }))
                      }
                      className="gg-cal-check"
                      style={{ "--cal": cal.color, "--cal-ink": readableTextOn(cal.color) }}
                    />
                    <span className="truncate">
                      {calendarName(cal)}
                    </span>
                    {cal.description?.trim() ? (
                      <span className="pointer-events-none absolute top-full left-2 z-30 mt-1 hidden w-52 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] leading-snug font-normal text-white shadow-lg group-hover:block">
                        {cal.description.trim()}
                      </span>
                    ) : null}
                  </label>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="gg-planner-panel min-w-0 flex-1 p-3 sm:p-4">
          <div className="mb-3 flex flex-col gap-3 border-b border-gg-border pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={goToday}
                className="gg-tool px-3 py-2 text-sm font-bold"
              >
                {t("Hôm nay")}
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goPrev}
                  className="gg-tool p-2"
                  aria-label={t("Trước")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="gg-tool p-2"
                  aria-label={t("Sau")}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <h1 className="font-display text-lg font-extrabold text-gg-text sm:text-xl">
                {isYearView ? currentDate.getUTCFullYear() : formatMonthTitle(currentDate)}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <ViewDropdown
                options={VIEW_OPTIONS}
                value={currentView}
                onChange={changeView}
              />
              <Link
                to="/schedule/settings"
                className="gg-tool gap-1.5 px-3 py-2 text-xs font-bold"
              >
                <Settings className="h-4 w-4" />
                {t("Cài đặt lịch")}
              </Link>
            </div>
          </div>

          {isYearView ? (
            <YearView
              year={currentDate.getUTCFullYear()}
              selected={selectedDate}
              today={today}
              timeZone={timeZone}
              events={enabledEvents}
              colorOf={colorOf}
              marks={marks}
              onSelectDay={openDay}
            />
          ) : (
          <div className="gg-planner-calendar">
            {/* Lịch chạy ở chế độ UTC và nhận sẵn giờ hiển thị của múi giờ đang xem */}
            <FullCalendar
              key={timeZone}
              ref={calendarRef}
              timeZone="UTC"
              now={() => wallNow(timeZone).toISOString()}
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView={currentView}
              initialDate={currentDate}
              dayCellClassNames={(arg) => dayClassNames(arg.date, marks)}
              dayHeaderClassNames={(arg) => (arg.view.type === "dayGridMonth" ? [] : dayClassNames(arg.date, marks))}
              headerToolbar={false}
              height="auto"
              expandRows
              stickyHeaderDates
              nowIndicator
              editable
              selectable
              selectMirror
              dayMaxEvents
              eventDisplay="block"
              firstDay={1}
              views={{
                // Đầu cột chế độ Ngày ghi cả ngày/tháng như chế độ Tuần
                timeGridDay: {
                  dayHeaderFormat: { weekday: "short", day: "numeric", month: "numeric" },
                },
              }}
              slotMinTime="00:00:00"
              slotMaxTime="24:00:00"
              allDaySlot
              allDayText={t("Cả ngày")}
              locale={CALENDAR_LOCALES[getLocale()]}
              slotLabelFormat={{
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              }}
              eventTimeFormat={{
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
              }}
              events={visibleEvents}
              eventContent={renderEventContent}
              eventMinHeight={MIN_EVENT_HEIGHT}
              eventShortHeight={32}
              datesSet={(info) => {
                // getDate() giữ đúng ngày đang xem, không bị kéo về đầu tuần/tháng
                const date = info.view.calendar.getDate();
                setDetail(null);
                setCurrentDate(date);
                setMiniMonth(date);
                setRange({ start: info.start, end: info.end });
              }}
              select={(info) => {
                if (!skipSelectRef.current) {
                  openCreateAt(info.start, info.end, info.allDay);
                }
                info.view.calendar.unselect();
              }}
              // Bấm vẫn mở được (màn cảm ứng, bàn phím); dùng chuột thì chỉ cần rê vào
              eventClick={(info) => {
                if (info.jsEvent?.target?.closest?.(".fc-gg-event__start")) return;
                hover.cancel();
                setDetail({ id: info.event.id, anchor: anchorOf(info.el) });
              }}
              eventMouseEnter={hover.enterEvent}
              eventMouseLeave={hover.leaveEvent}
              eventDragStart={hover.startDrag}
              eventDragStop={hover.stopDrag}
              eventResizeStart={hover.startDrag}
              eventResizeStop={hover.stopDrag}
              eventDrop={moveEvent}
              eventResize={moveEvent}
            />
          </div>
          )}
        </section>
      </div>

      <EventEditorModal
        open={Boolean(modal)}
        initial={modal}
        calendars={state.calendars}
        viewTimeZone={timeZone}
        onClose={() => setModal(null)}
        onSave={saveEvent}
        onDelete={() =>
          requestDelete({ eventId: modal.id, slotDate: modal.slotDate }, modal.title)
        }
      />

      {showDetail ? (
        <EventDetailPopover
          key={detail.id}
          anchor={detail.anchor}
          event={toDisplay(detailOccurrence, timeZone)}
          today={today}
          calendar={{
            name: calendarName(detailCalendar) || defaultCalendarName(),
            color: calendarColor(state, detailOccurrence.calendarId),
          }}
          recurrenceText={recurrenceText}
          autoFocus={!detail.hover}
          onMouseEnter={hover.cancel}
          onMouseLeave={hover.scheduleClose}
          onClose={closeDetail}
          onEdit={() => {
            hover.cancel();
            openEdit(detailOccurrence);
          }}
          onDelete={() => {
            // Đóng hẳn khung: nếu để nó hiện lại sau khi Hủy thì con trỏ không còn ở trên để đóng
            hover.cancel();
            setDetail(null);
            requestDelete(targetOf(detailOccurrence), detailOccurrence.title);
          }}
          onOpenAttachment={(attachment) => {
            setDetail(null);
            startStudy(attachment);
          }}
        />
      ) : null}

      {deleteRequest ? (
        <ConfirmDeleteModal
          title={t("Xóa sự kiện?")}
          itemName={deleteRequest.title}
          warning={t("Sự kiện sẽ bị xóa khỏi Đồng hồ thời không và không thể khôi phục.")}
          onCancel={() => setDeleteRequest(null)}
          onConfirm={deleteRequest.onConfirm}
        />
      ) : null}

      {scopeRequest ? (
        <RecurrenceScopeModal
          title={scopeRequest.title}
          scopes={scopeRequest.scopes}
          onCancel={cancelScope}
          onConfirm={(scope) => {
            setScopeRequest(null);
            scopeRequest.onConfirm(scope);
          }}
        />
      ) : null}
    </div>
  );
}

export default StudyPlanner;
