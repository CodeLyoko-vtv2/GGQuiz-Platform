import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Bell, Compass, Menu, Palette, Search, Shop } from "../icons";
import { usePlannerNotifications } from "../../context/PlannerNotificationsContext";
import { useUserSettings } from "../../context/UserSettingsContext";
import CoinChip from "../rewards/CoinChip";
import AvatarMark from "../profile/AvatarMark";
import ProfileDropdown from "../profile/ProfileDropdown";
import useUiStyle from "../../hooks/useUiStyle";
import SoundMenu from "./SoundMenu";
import { otherUiStyle, uiStyleLabel } from "../../domain/uiStyle";
import { startTour } from "../tour/tourStore";
import { t } from "../../i18n";

function Topbar({
  onOpenMobileMenu = () => {},
  isCollapsed = false,
  aiOpen = false,
  aiSidebarWidth = 360,
}) {
  const navigate = useNavigate();
  const { user } = useUserSettings();
  const [profileOpen, setProfileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { uiStyle, toggleUiStyle } = useUiStyle();
  const nextStyleName = uiStyleLabel(otherUiStyle(uiStyle));
  const profileRef = useRef(null);
  const bellRef = useRef(null);
  const plannerNotes = usePlannerNotifications();
  const unreadCount = plannerNotes?.unreadCount || 0;
  const notifications = plannerNotes?.notifications || [];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchKeyDown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <header
      className={`gg-topbar fixed top-0 right-0 left-0 z-40 flex h-16 items-center gap-2 border-b border-gg-accent/20 bg-gg-surface px-3 transition-all duration-300 sm:gap-3 sm:px-4 md:gap-4 md:px-6 ${
        isCollapsed ? "md:left-20" : "md:left-64"
      } ${aiOpen ? "md:right-(--gg-ai-width)" : ""}`}
      style={{ "--gg-ai-width": `${aiSidebarWidth}px` }}
    >
      <button
        type="button"
        onClick={onOpenMobileMenu}
        className="rounded-lg flex h-10 w-10 shrink-0 items-center justify-center border border-gg-accent/30 text-gg-text transition hover:border-gg-accent md:hidden"
        aria-label={t("Mở menu")}
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex min-w-0 flex-1 justify-start">
        {/* Điện thoại: ô hẹp giữa các nút, khi đang gõ thì trải rộng cả thanh */}
        <div className="relative w-full max-w-md max-sm:focus-within:absolute max-sm:focus-within:inset-0 max-sm:focus-within:z-50 max-sm:focus-within:flex max-sm:focus-within:items-center max-sm:focus-within:max-w-none max-sm:focus-within:w-auto max-sm:focus-within:bg-gg-surface max-sm:focus-within:px-3 lg:max-w-lg" data-tour="search">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400 max-sm:[div:focus-within>&]:left-6" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={t("Tìm bộ thẻ, bí kíp, kệ sách, hành trang, người dùng...")}
            aria-label={t("Tìm bộ thẻ, bí kíp, kệ sách, hành trang, người dùng...")}
            className="w-full border border-gg-accent/25 bg-gg-input py-2.5 pr-4 pl-10 text-sm text-gg-text outline-none transition placeholder:text-gg-muted focus:border-gg-accent"
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Khung trợ thủ chiếm bớt chiều ngang nên khi mở thì chỉ màn hình rộng mới đủ chỗ cho số dư */}
        <CoinChip compact={aiOpen} />

        <NavLink
          to="/shop"
          data-sfx="hover"
          title={t("Cửa hàng")}
          aria-label={t("Cửa hàng")}
          className={({ isActive }) =>
            `gg-shoplink ${isActive ? "gg-shoplink--active" : ""} ${aiOpen ? "gg-shoplink--compact" : ""}`
          }
        >
          <Shop className="h-5 w-5" />
          <span className="gg-shoplink__label">{t("Cửa hàng")}</span>
        </NavLink>

        <div className="flex items-center gap-1.5 sm:gap-2" data-tour="appearance">
          {/* Đổi nhanh Valorant ↔ Fantasy từ mọi trang */}
          <button
            type="button"
            data-sfx="hover"
            onClick={toggleUiStyle}
            title={t("Chuyển sang phong cách {name}", { name: nextStyleName })}
            aria-label={t("Chuyển sang phong cách {name}", { name: nextStyleName })}
            // Điện thoại: đổi phong cách trong menu ảnh đại diện
            className="rounded-lg flex h-10 w-10 items-center justify-center border border-gg-accent/30 text-gg-text transition hover:border-gg-accent max-sm:hidden"
          >
            <Palette className="h-5 w-5" />
          </button>

          <button
            type="button"
            data-sfx="hover"
            onClick={() => startTour("global")}
            title={t("Hướng dẫn sử dụng trang web")}
            aria-label={t("Hướng dẫn sử dụng trang web")}
            className="rounded-lg flex h-10 w-10 items-center justify-center border border-gg-accent/30 text-gg-text transition hover:border-gg-accent max-sm:hidden"
          >
            <Compass className="h-5 w-5" />
          </button>

          <SoundMenu />
        </div>

        <div className="relative" ref={bellRef}>
          <button
            type="button"
            aria-label={t("Thông báo")}
            onClick={() => {
              setBellOpen((open) => !open);
              if (typeof Notification !== "undefined" && Notification.permission === "default") {
                Notification.requestPermission().catch(() => {});
              }
            }}
            className="rounded-lg relative flex h-10 w-10 items-center justify-center border border-gg-accent/30 text-gg-text hover:border-gg-accent"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 ? (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gg-accent px-1 text-[10px] font-bold text-gg-on-accent">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </button>
          {bellOpen ? (
            <div className="gg-menu absolute right-0 z-50 mt-2 w-80 overflow-hidden">
              <div className="flex items-center justify-between border-b border-gg-accent/20 px-4 py-3">
                <p className="font-display text-sm font-bold tracking-wide text-gg-text uppercase">{t("Thông báo")}</p>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => plannerNotes?.markAllRead?.()}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    {t("Đánh dấu đã đọc")}
                  </button>
                ) : null}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-gray-400">
                    {t("Chưa có thông báo")}
                  </p>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        plannerNotes?.markRead?.(item.id, item.source);
                        setBellOpen(false);
                        navigate(item.link || "/schedule");
                      }}
                      className={`block w-full border-b border-gray-50 px-4 py-3 text-left hover:bg-gray-50 ${
                        item.read ? "opacity-70" : ""
                      }`}
                    >
                      <p className="text-sm font-bold text-gray-900">{item.title}</p>
                      <p className="mt-0.5 text-xs text-gray-500">{item.body}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            aria-label={t("Hồ sơ")}
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((open) => !open)}
            className="mx-2 flex h-10 w-10 items-center justify-center rounded-full"
          >
            <AvatarMark user={user} />
          </button>
          <ProfileDropdown open={profileOpen} onClose={() => setProfileOpen(false)} />
        </div>
      </div>
    </header>
  );
}

export default Topbar;
