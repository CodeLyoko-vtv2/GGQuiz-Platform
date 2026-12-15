import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Compass, Menu, Palette, Search, Shop } from "../icons";
import { useUserSettings } from "../../context/UserSettingsContext";
import CoinChip from "../rewards/CoinChip";
import TopUpButton from "../rewards/TopUpButton";
import ThemeToggle from "../common/ThemeToggle";
import NotificationBell from "./NotificationBell";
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
  const [searchQuery, setSearchQuery] = useState("");
  const { uiStyle, toggleUiStyle } = useUiStyle();
  const nextStyleName = uiStyleLabel(otherUiStyle(uiStyle));
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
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

      {/* Thứ tự: Nạp GGCoin → số dư → Cửa hàng → Hướng dẫn → Âm thanh → Sáng/Tối → Phong cách → Thông báo → Ảnh đại diện */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <TopUpButton compact={aiOpen} />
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
          {/* Ẩn trên điện thoại bằng thẻ bọc: .gg-topbtn / .gg-daynight không thuộc layer nên thắng max-sm:hidden */}
          <span className="flex max-sm:hidden">
            <button
              type="button"
              data-sfx="hover"
              onClick={() => startTour("global")}
              title={t("Hướng dẫn sử dụng trang web")}
              aria-label={t("Hướng dẫn sử dụng trang web")}
              className="gg-topbtn"
            >
              <Compass className="h-5 w-5" />
            </button>
          </span>

          <SoundMenu />

          {/* Điện thoại: đổi chế độ và phong cách trong Cài đặt → Giao diện */}
          <span className="flex items-center gap-1.5 max-sm:hidden sm:gap-2">
            <ThemeToggle />

            <button
              type="button"
              data-sfx="hover"
              onClick={toggleUiStyle}
              title={t("Chuyển sang phong cách {name}", { name: nextStyleName })}
              aria-label={t("Chuyển sang phong cách {name}", { name: nextStyleName })}
              className="gg-topbtn"
            >
              <Palette className="h-5 w-5" />
            </button>
          </span>
        </div>

        <NotificationBell />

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
