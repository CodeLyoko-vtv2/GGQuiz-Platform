// Chuông thông báo trên thanh đầu trang: danh sách mở / đóng mượt (styles/components.css, .gg-bell*),
// mỗi thông báo có biểu tượng theo loại và thời gian tương đối. Có thông báo mới thì chuông rung kèm
// tiếng báo khẽ (theo công tắc âm thanh).
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, Egg, FileCheck2, ShieldAlert } from "lucide-react";
import { Bell } from "../icons";
import { usePlannerNotifications } from "../../context/PlannerNotificationsContext";
import useClickOutside from "../../hooks/useClickOutside";
import { playUiSound } from "../../utils/uiSound";
import Coin from "../rewards/Coin";
import { intlLocale, t } from "../../i18n";

const STEPS = [
  [60, "second"],
  [60, "minute"],
  [24, "hour"],
  [7, "day"],
  [4.35, "week"],
  [12, "month"],
  [Infinity, "year"],
];

/** "3 phút trước" theo ngôn ngữ giao diện. */
function relativeTime(value) {
  const time = Date.parse(value || "");
  if (!Number.isFinite(time)) return "";
  let amount = (time - Date.now()) / 1000;
  for (const [size, unit] of STEPS) {
    if (Math.abs(amount) < size) {
      return new Intl.RelativeTimeFormat(intlLocale(), { numeric: "auto" }).format(Math.round(amount), unit);
    }
    amount /= size;
  }
  return "";
}

function KindIcon({ item }) {
  if (item.source === "planner") return <CalendarClock className="h-4 w-4" />;
  if (item.type === "billing") return <Coin className="h-4 w-4" />;
  if (item.type === "warning") return <ShieldAlert className="h-4 w-4" />;
  if (item.type === "hatchery") return <Egg className="h-4 w-4" />;
  if (String(item.type || "").startsWith("exam")) return <FileCheck2 className="h-4 w-4" />;
  return <Bell className="h-4 w-4" />;
}

function NotificationBell() {
  const navigate = useNavigate();
  const notes = usePlannerNotifications();
  const [open, setOpen] = useState(false);
  const [ringKey, setRingKey] = useState(0);
  const rootRef = useRef(null);
  const lastUnread = useRef(null);
  const unread = notes?.unreadCount || 0;
  const items = notes?.notifications || [];

  useClickOutside(rootRef, () => setOpen(false), { enabled: open });

  // Số chưa đọc tăng (không tính lần tải đầu) là có thông báo mới
  useEffect(() => {
    if (lastUnread.current !== null && unread > lastUnread.current) {
      playUiSound("notify");
      setRingKey((key) => key + 1);
    }
    lastUnread.current = unread;
  }, [unread]);

  const toggle = () => {
    setOpen((value) => !value);
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        data-sfx
        aria-label={unread ? t("Thông báo ({count} chưa đọc)", { count: unread }) : t("Thông báo")}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={toggle}
        className="gg-topbtn gg-bell"
      >
        <span key={ringKey} className="gg-bell__icon" data-ring={ringKey > 0 || undefined}>
          <Bell className="h-5 w-5" />
        </span>
        {unread > 0 ? <span className="gg-bell__count">{unread > 9 ? "9+" : unread}</span> : null}
      </button>

      <div className="gg-menu gg-bell__panel" data-open={open || undefined} inert={!open || undefined}>
        <div className="flex items-center justify-between gap-2 border-b border-gg-border px-4 py-3">
          <p className="font-display text-sm font-bold tracking-wide text-gg-text uppercase">
            {t("Thông báo")}
            {unread ? <span className="gg-bell__pill">{unread}</span> : null}
          </p>
          {unread > 0 ? (
            <button
              type="button"
              onClick={() => notes?.markAllRead?.()}
              className="text-xs font-semibold text-(--gg-accent-text) hover:underline"
            >
              {t("Đánh dấu đã đọc")}
            </button>
          ) : null}
        </div>
        <ul className="max-h-96 overflow-y-auto overscroll-contain">
          {items.length === 0 ? (
            <li className="gg-empty px-4 py-10 text-center text-sm text-gg-muted">{t("Chưa có thông báo")}</li>
          ) : (
            items.map((item) => (
              <li key={`${item.source}-${item.id}`}>
                <button
                  type="button"
                  data-read={item.read || undefined}
                  onClick={() => {
                    notes?.markRead?.(item.id, item.source);
                    setOpen(false);
                    navigate(item.link || "/schedule");
                  }}
                  className="gg-bell__item"
                >
                  <span className="gg-bell__kind" data-kind={item.source === "planner" ? "planner" : item.type || "info"}>
                    <KindIcon item={item} />
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-sm font-bold text-gg-text">{item.title}</span>
                    {item.body ? <span className="mt-0.5 line-clamp-2 block text-xs text-gg-muted">{item.body}</span> : null}
                    <span className="mt-1 block text-[11px] text-gg-muted">{relativeTime(item.createdAt || item.at)}</span>
                  </span>
                  {item.read ? null : <span className="gg-bell__dot" aria-label={t("Chưa đọc")} />}
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

export default NotificationBell;
