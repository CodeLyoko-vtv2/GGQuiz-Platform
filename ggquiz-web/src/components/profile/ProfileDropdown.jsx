import {
  HelpCircle,
  LogOut,
  Moon,
  Palette,
  Settings,
  Store,
  Sun,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { decodeJwtPayload } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import useUiStyle from "../../hooks/useUiStyle";
import SoundControls from "../layout/SoundControls";
import Coin from "../rewards/Coin";
import { uiStyleLabel } from "../../domain/uiStyle";
import { t } from "../../i18n";
import { profilePath } from "../../domain/username";
import { rankProgress } from "../../domain/ranks";
import { intlLocale } from "../../i18n";
import AvatarMark from "./AvatarMark";
import UserIdentityBadge from "./UserIdentityBadge";

function ProfileDropdown({ open, onClose }) {
  const navigate = useNavigate();
  const { user, theme, setTheme, openModal, logout } = useUserSettings();
  const { uiStyle, toggleUiStyle } = useUiStyle();

  if (!open) return null;
  const xp = user?.xp || 0;
  const { rank, next, ratio, remaining } = rankProgress(xp);
  const number = (value) => value.toLocaleString(intlLocale());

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

      <div className="border-b border-gg-border px-4 py-3" data-rank={rank.id}>
        <p className="text-[10px] font-bold tracking-wide text-gg-muted uppercase">{t("Hạng đấu")}</p>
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
      </div>

      <div className="p-2">
        <button type="button" onClick={openProfile} className="menu-row">
          <UserRound className="h-4 w-4" /> {t("Hồ sơ")}
        </button>
        <button type="button" onClick={() => go("settings")} className="menu-row">
          <Settings className="h-4 w-4" /> {t("Cài đặt")}
        </button>
        <button
          type="button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="menu-row justify-between"
        >
          <span className="inline-flex items-center gap-2">
            {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {t("Giao diện")}
          </span>
          <span className="text-xs font-bold text-slate-400">{theme === "dark" ? t("Tối") : t("Sáng")}</span>
        </button>
        <button type="button" onClick={toggleUiStyle} className="menu-row justify-between">
          <span className="inline-flex items-center gap-2">
            <Palette className="h-4 w-4" />
            {t("Phong cách")}
          </span>
          <span className="text-xs font-bold text-slate-400">{uiStyleLabel(uiStyle)}</span>
        </button>
        {/* Điện thoại không có nút âm thanh trên thanh đầu trang */}
        <div className="border-y border-gg-border px-3 py-3 sm:hidden">
          <SoundControls />
        </div>
        <button type="button" onClick={() => go("help")} className="menu-row">
          <HelpCircle className="h-4 w-4" /> {t("Trung tâm trợ giúp")}
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            navigate("/shop");
          }}
          className="menu-row"
        >
          <Store className="h-4 w-4" /> {t("Cửa hàng")}
        </button>
        <button type="button" onClick={() => go("topup")} className="menu-row">
          <Coin className="h-4 w-4" /> {t("Nạp GGCoin")}
        </button>
        <button
          type="button"
          onClick={() => {
            logout();
            onClose();
            navigate("/login");
          }}
          className="menu-row text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          <LogOut className="h-4 w-4" /> {t("Đăng xuất")}
        </button>
      </div>
    </div>
  );
}

export default ProfileDropdown;
