import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  AlignLeft,
  CalendarDays,
  ExternalLink,
  Pencil,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import { Decks } from "../icons";
import { sameDay } from "../../utils/calendarGrid";
import { intlLocale, t } from "../../i18n";

// Buổi nhận vào là giờ hiển thị (wall date) nên định dạng theo UTC để không quy đổi lần nữa
const DATE_PARTS = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
const TIME_PARTS = { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" };

const format = (date, parts) => new Intl.DateTimeFormat(intlLocale(), parts).format(date);
const formatTime = (date) => format(date, TIME_PARTS);

function formatDate(date, today) {
  const thisYear = date.getUTCFullYear() === today.getUTCFullYear();
  return format(date, thisYear ? DATE_PARTS : { ...DATE_PARTS, year: "numeric" });
}

/** [dòng ngày, dòng giờ] của một buổi. */
function formatWhen({ start, end, allDay }, today) {
  const from = new Date(start);
  const to = new Date(end || start);
  if (allDay) {
    // Mốc kết thúc của sự kiện cả ngày là 0 giờ hôm sau
    const last = new Date(Math.max(to.getTime() - 1, from.getTime()));
    const dates = sameDay(from, last)
      ? formatDate(from, today)
      : `${formatDate(from, today)} – ${formatDate(last, today)}`;
    return [dates, t("Cả ngày")];
  }
  if (sameDay(from, to)) {
    return [formatDate(from, today), `${formatTime(from)} – ${formatTime(to)}`];
  }
  return [
    `${formatDate(from, today)}, ${formatTime(from)}`,
    t("đến {formatDate}, {format}", { formatDate: formatDate(to, today), format: formatTime(to) }),
  ];
}

function ActionButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="rounded-lg p-2 text-gg-muted transition hover:bg-gray-100 hover:text-gg-text dark:hover:bg-white/10"
    >
      {children}
    </button>
  );
}

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gg-muted" aria-label={label} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/**
 * Khung chi tiết nổi cạnh sự kiện đang được rê chuột vào hoặc vừa bấm.
 * `anchor` là vị trí của thẻ sự kiện theo tọa độ trang.
 */
function EventDetailPopover({
  event,
  today,
  calendar,
  recurrenceText,
  anchor,
  autoFocus = true,
  onMouseEnter,
  onMouseLeave,
  onClose,
  onEdit,
  onDelete,
  onOpenAttachment,
}) {
  const ref = useRef(null);
  const [dateLine, timeLine] = formatWhen(event, today);
  const { attachment } = event;
  const note = String(event.note || "").trim();

  // Đặt bên phải thẻ, không đủ chỗ thì bên trái, cuối cùng là dưới / trên thẻ
  useLayoutEffect(() => {
    const el = ref.current;
    const { offsetWidth: width, offsetHeight: height } = el;
    const gap = 8;
    // Giữ khung trong vùng nội dung: nằm dưới lớp của thanh bên và Siêu thú hộ mệnh nên không được lấn vào
    const area = document.querySelector("main")?.getBoundingClientRect();
    const minLeft = window.scrollX + (area?.left ?? 0) + gap;
    const maxRight =
      window.scrollX + (area?.right ?? document.documentElement.clientWidth) - gap;
    const minTop = window.scrollY + 72; // dưới thanh trên cùng
    const maxBottom = window.scrollY + window.innerHeight - gap;

    let left = anchor.right + gap;
    let top = anchor.top;
    if (left + width > maxRight) left = anchor.left - gap - width;
    if (left < minLeft) {
      left = Math.max(minLeft, Math.min(anchor.left, maxRight - width));
      top = anchor.bottom + gap;
      if (top + height > maxBottom) top = anchor.top - gap - height;
    }
    el.style.left = `${left}px`;
    el.style.top = `${Math.max(minTop, Math.min(top, maxBottom - height))}px`;
    // Mở bằng rê chuột thì không giành tiêu điểm của người dùng
    if (autoFocus) el.focus({ preventScroll: true });
  }, [anchor, autoFocus]);

  // Phải nghe sự kiện gốc của DOM: onMouseEnter của React chạy ngay lúc "mouseout", tức là trước khi
  // lịch báo "rời sự kiện" (mouseleave), nên lệnh giữ khung sẽ bị lệnh hẹn đóng ghi đè
  useEffect(() => {
    const el = ref.current;
    el.addEventListener("mouseenter", onMouseEnter);
    el.addEventListener("mouseleave", onMouseLeave);
    return () => {
      el.removeEventListener("mouseenter", onMouseEnter);
      el.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [onMouseEnter, onMouseLeave]);

  useEffect(() => {
    const width = window.innerWidth;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    const onPointerDown = (e) => {
      if (!ref.current.contains(e.target)) onClose(e);
    };
    // Chỉ đổi chiều ngang mới làm lệch vị trí (thanh địa chỉ di động chỉ đổi chiều cao)
    const onResize = () => {
      if (window.innerWidth !== width) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onResize);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={t("Chi tiết sự kiện: {title}", { title: event.title })}
      tabIndex={-1}
      // z-39: trên lịch nhưng trượt xuống dưới thanh trên cùng (z-40) khi cuộn trang
      className="absolute z-[39] w-[360px] max-w-[calc(100vw-16px)] gg-menu outline-none dark:border-gg-border"
    >
      <div className="flex justify-end gap-1 px-2 pt-2">
        <ActionButton label={t("Chỉnh sửa sự kiện")} onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </ActionButton>
        <ActionButton label={t("Xóa sự kiện")} onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
        </ActionButton>
        <ActionButton label={t("Đóng")} onClick={() => onClose()}>
          <X className="h-4 w-4" />
        </ActionButton>
      </div>

      <div className="max-h-[min(60vh,420px)] space-y-3 overflow-y-auto px-4 pb-4 text-sm">
        <div className="flex gap-3">
          <span
            className="mt-1.5 h-4 w-4 shrink-0 rounded-sm"
            style={{ backgroundColor: calendar.color }}
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl leading-snug font-bold break-words">{event.title}</h2>
            <p className="mt-0.5 font-medium">{dateLine}</p>
            <p className="text-gg-muted">{timeLine}</p>
            {recurrenceText ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-gg-muted">
                <Repeat className="h-3.5 w-3.5 shrink-0" />
                {recurrenceText}
              </p>
            ) : null}
          </div>
        </div>

        <Row icon={CalendarDays} label={t("Lịch")}>
          <p className="font-medium break-words">{calendar.name}</p>
        </Row>

        {attachment ? (
          <Row icon={Decks} label={t("Bài học đính kèm")}>
            <button
              type="button"
              onClick={() => onOpenAttachment(attachment)}
              title={attachment.url || attachment.title}
              className="inline-flex max-w-full items-center gap-1.5 text-left font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              <span className="min-w-0 break-all">
                {attachment.title || attachment.url}
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </button>
          </Row>
        ) : null}

        {note ? (
          <Row icon={AlignLeft} label={t("Mô tả")}>
            <p className="break-words whitespace-pre-wrap">{note}</p>
          </Row>
        ) : null}
      </div>
    </div>,
    document.body
  );
}

export default EventDetailPopover;
