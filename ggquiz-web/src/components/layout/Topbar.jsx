import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Menu, Palette, Search, Volume2, VolumeX } from "../icons";
import { usePlannerNotifications } from "../../context/PlannerNotificationsContext";
import { useUserSettings } from "../../context/UserSettingsContext";
import JoinExamButton from "../exams/JoinExamButton";
import AvatarMark from "../profile/AvatarMark";
import ProfileDropdown from "../profile/ProfileDropdown";
import useUiStyle from "../../hooks/useUiStyle";
import useUiSound from "../../hooks/useUiSound";
import { otherUiStyle, uiStyleLabel } from "../../domain/uiStyle";
import { t } from "../../i18n";

function Topbar({
  onOpenMobileMenu = () => {},
  isCollapsed = false,
  aiOpen = false,
  aiSidebarWidth = 360,
}) {
  const navigate = useNavigate();
  const { user, openModal, isPremium, upgradePending } = useUserSettings();
  const [profileOpen, setProfileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { uiStyle, toggleUiStyle } = useUiStyle();
  const nextStyleName = uiStyleLabel(otherUiStyle(uiStyle));
  const { soundOn, toggleSound } = useUiSound();
  const soundLabel = soundOn ? t("Tắt âm thanh giao diện") : t("Bật âm thanh giao diện");
  const profileRef = useRef(null);
  const bellRef = useRef(null);
  const plannerNotes = usePlannerNotifications();
  const unreadCount = plannerNotes?.unreadCount || 0;
  // Thần thú hộ mệnh mở trên màn hình hẹp thì nhường chỗ cho tìm kiếm; nâng cấp vẫn có trong menu ảnh đại diện
  const premiumRoom = aiOpen ? "max-xl:hidden!" : "";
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
      className={`gg-topbar fixed top-0 left-0 z-40 flex h-16 items-center gap-2 border-b border-gg-accent/20 bg-gg-surface px-3 transition-all duration-300 sm:gap-3 sm:px-4 md:gap-4 md:px-6 ${
        isCollapsed ? "md:left-20" : "md:left-64"
      }`}
      style={{
        right: aiOpen ? `min(${aiSidebarWidth}px, 100vw)` : 0,
      }}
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
        <div className="relative w-full max-w-md lg:max-w-lg">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder={t("Tìm bộ thẻ, bí kíp, sách điện tử...")}
            aria-label={t("Tìm bộ thẻ, bí kíp, sách điện tử...")}
            className="w-full border border-gg-accent/25 bg-gg-input py-2.5 pr-4 pl-10 text-sm text-gg-text outline-none transition placeholder:text-gg-muted focus:border-gg-accent"
          />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {/* Khung Thần thú hộ mệnh chiếm bớt chiều ngang nên chỉ màn hình rộng mới đủ chỗ cho chữ */}
        <JoinExamButton
          className="h-10"
          labelClassName={aiOpen ? "hidden 2xl:inline" : "hidden lg:inline"}
        />

        <button
          type="button"
          disabled={upgradePending && !isPremium}
          onClick={() => openModal("premium")}
          // Dùng "!" vì .gg-btn-primary đặt display riêng, đè lên class ẩn thông thường
          className={`hidden items-center whitespace-nowrap px-5 py-2 font-display text-sm font-bold tracking-[0.08em] uppercase transition max-lg:hidden! lg:inline-flex lg:px-6 ${premiumRoom} ${
            isPremium
              ? "rounded-lg border border-gg-accent bg-gg-bg text-gg-accent"
              : upgradePending
                ? "rounded-lg cursor-not-allowed border border-gg-muted/40 bg-gg-panel text-gg-muted"
                : "gg-btn-primary"
          }`}
        >
          {isPremium ? "Premium" : upgradePending ? t("Đang xử lý") : t("Nâng cấp Premium")}
        </button>
        {/* Điện thoại không đủ chỗ: nâng cấp Premium đã có trong menu ảnh đại diện */}
        <button
          type="button"
          disabled={upgradePending && !isPremium}
          onClick={() => openModal("premium")}
          className={`inline-flex whitespace-nowrap px-3 py-2 font-display text-xs font-bold tracking-[0.08em] uppercase max-sm:hidden! lg:hidden! ${premiumRoom} ${
            isPremium
              ? "rounded-lg border border-gg-accent bg-gg-bg text-gg-accent"
              : upgradePending
                ? "rounded-lg cursor-not-allowed border border-gg-muted/40 bg-gg-panel text-gg-muted"
                : "gg-btn-primary"
          }`}
        >
          {isPremium ? "Premium" : upgradePending ? t("Chờ duyệt") : t("Nâng cấp Premium")}
        </button>

        {/* Đổi nhanh Valorant ↔ Fantasy từ mọi trang */}
        <button
          type="button"
          data-sfx="hover"
          onClick={toggleUiStyle}
          title={t("Chuyển sang phong cách {name}", { name: nextStyleName })}
          aria-label={t("Chuyển sang phong cách {name}", { name: nextStyleName })}
          className="rounded-lg flex h-10 w-10 items-center justify-center border border-gg-accent/30 text-gg-text transition hover:border-gg-accent"
        >
          <Palette className="h-5 w-5" />
        </button>

        {/* Điện thoại: công tắc nằm trong menu ảnh đại diện */}
        <button
          type="button"
          data-sfx="hover"
          onClick={toggleSound}
          title={soundLabel}
          aria-label={soundLabel}
          aria-pressed={soundOn}
          className="rounded-lg flex h-10 w-10 items-center justify-center border border-gg-accent/30 text-gg-text transition hover:border-gg-accent max-sm:hidden"
        >
          {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-gg-muted" />}
        </button>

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
            className="gg-avatar flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gg-accent text-sm font-bold text-gg-on-accent"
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
