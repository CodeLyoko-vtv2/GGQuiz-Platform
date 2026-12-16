import { ChevronRight, HelpCircle, LogOut, Settings, Store, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { decodeJwtPayload } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import useAccountActions from "../../hooks/useAccountActions";
import SoundControls from "../layout/SoundControls";
import Coin from "../rewards/Coin";
import { t } from "../../i18n";
import { profilePath } from "../../domain/username";
import { rankProgress } from "../../domain/ranks";
import { intlLocale } from "../../i18n";
import AvatarMark from "./AvatarMark";
import UserIdentityBadge from "./UserIdentityBadge";

function ProfileDropdown({ open, onClose }) {
  const navigate = useNavigate();
  const { user, openModal, logout } = useUserSettings();
  const { openShop, openTopUp, openHelp } = useAccountActions();

  if (!open) return null;
  const xp = user?.xp || 0;
  const { rank, next, ratio, remaining } = rankProgress(xp);
  const number = (value) => value.toLocaleString(intlLocale());

  /** Đóng menu rồi chạy hành động dùng chung (cùng hành vi với nút trên thanh đầu trang). */
  const run = (action) => {
    onClose();
    action();
  };

  const go = (name) => {
    onClose();
    openModal(name);
  };

  // Hồ sơ của chính mình: ưu tiên id trong user đã lưu, dự phòng lấy từ token
  const myId = user?.id ?? decodeJwtPayload(localStorage.getItem("token") || "")?.userId;
  const openProfile = () => {
    onClose();
    if (myId) navigate(profilePath({ ...user, id: myId }));
  };

  return (
    <div className="gg-menu absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto">
      <div className="border-b border-gg-accent/40 bg-(--gg-hero-bg) px-4 py-4 text-(color:--gg-hero-text)">
        <div className="flex items-center gap-3">
          <AvatarMark user={user} size="lg" />
          <div className="min-w-0">
            <UserIdentityBadge user={user} size="md" inverse />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => go("ranks")}
        title={t("Xem lộ trình Rank & XP")}
        className="gg-rankrow block w-full cursor-pointer border-b border-gg-border px-4 py-3 text-left"
        data-rank={rank.id}
      >
        <p className="flex items-center justify-between text-[10px] font-bold tracking-wide text-gg-muted uppercase">
          {t("Xếp hạng")}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </p>
        <div className="mt-1 flex items-center justify-between">
          <p className="text-sm font-extrabold text-gg-text">{t(rank.name)}</p>
          <p className="text-xs font-semibold text-gg-muted">{number(xp)} XP</p>
        </div>
        <div className="gg-xpbar mt-2">
          <span style={{ width: `${Math.max(2, ratio * 100)}%` }} />
        </div>
        {next ? (
          <p className="mt-1.5 text-xs text-gg-muted">
            {t("Còn {amount} XP nữa lên {rank}", { amount: number(remaining), rank: t(next.name) })}
          </p>
        ) : null}
      </button>

      <div className="gg-account-menu p-2">
        <button type="button" onClick={openProfile} className="menu-row">
          <UserRound className="h-4 w-4" /> {t("Hồ sơ")}
        </button>
        <button type="button" onClick={() => go("settings")} className="menu-row">
          <Settings className="h-4 w-4" /> {t("Cài đặt")}
        </button>
        {/* Điện thoại không có nút âm thanh trên thanh đầu trang */}
        <div className="border-y border-gg-border px-3 py-3 sm:hidden">
          <SoundControls />
        </div>
        <div className="gg-account-menu__sep" aria-hidden="true" />
        <button type="button" onClick={() => run(openShop)} className="menu-row">
          <Store className="h-4 w-4" /> {t("Cửa hàng")}
        </button>
        <button type="button" onClick={() => run(openTopUp)} className="menu-row gg-account-menu__topup">
          <Coin className="h-4 w-4" /> {t("Nạp GGCoin")}
        </button>
        <button type="button" onClick={() => run(openHelp)} className="menu-row">
          <HelpCircle className="h-4 w-4" /> {t("Trung tâm trợ giúp")}
        </button>
        <div className="gg-account-menu__sep" aria-hidden="true" />
        <button
          type="button"
          onClick={() => {
            logout();
            onClose();
            navigate("/login");
          }}
          className="menu-row gg-account-menu__logout"
        >
          <LogOut className="h-4 w-4" /> {t("Đăng xuất")}
        </button>
      </div>
    </div>
  );
}

export default ProfileDropdown;
