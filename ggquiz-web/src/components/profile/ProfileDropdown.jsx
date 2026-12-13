import { useEffect, useState } from "react";
import {
  Crown,
  HelpCircle,
  LogOut,
  Moon,
  Palette,
  Settings,
  Sun,
  UserRound,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api, { decodeJwtPayload } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import useUiStyle from "../../hooks/useUiStyle";
import useUiSound from "../../hooks/useUiSound";
import { uiStyleLabel } from "../../domain/uiStyle";
import { t } from "../../i18n";
import { profilePath } from "../../domain/username";
import AvatarMark from "./AvatarMark";
import UserIdentityBadge from "./UserIdentityBadge";

const RANK_COLOR = {
  iron: "from-slate-400 to-slate-600",
  bronze: "from-orange-400 to-amber-700",
  silver: "from-slate-300 to-slate-500",
  gold: "from-amber-300 to-yellow-500",
  plat: "from-cyan-300 to-teal-500",
  diamond: "from-sky-300 to-indigo-500",
  challenger: "from-fuchsia-400 to-purple-600",
};

function ProfileDropdown({ open, onClose }) {
  const navigate = useNavigate();
  const { user, theme, setTheme, openModal, logout, isPremium } = useUserSettings();
  const { uiStyle, toggleUiStyle } = useUiStyle();
  const { soundOn, toggleSound } = useUiSound();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    api
      .get("/users/profile/stats")
      .then(({ data }) => {
        if (!cancelled) setStats(data.stats);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;
  const rank = stats?.rank;
  const badges = stats?.badges || [];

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
    <div className="gg-menu absolute right-0 z-50 mt-2 w-80 overflow-hidden">
      <div className="border-b border-gg-accent/40 bg-(--gg-hero-bg) px-4 py-4 text-(color:--gg-hero-text)">
        <div className="flex items-center gap-3">
          <AvatarMark user={user} size="lg" className="ring-white/80" />
          <div className="min-w-0">
            <UserIdentityBadge user={user} size="md" inverse />
            {isPremium ? (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-300/90 px-2 py-0.5 text-[10px] font-black text-slate-900">
                <Crown className="h-3 w-3" /> PREMIUM
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="border-b border-slate-100 px-4 py-3">
        <p className="text-[10px] font-bold tracking-wide text-slate-400 uppercase">{t("Hạng đấu")}</p>
        <div className="mt-1 flex items-center justify-between">
          <p className="text-sm font-extrabold text-slate-900">{t(rank?.name || "Sắt")}</p>
          <p className="text-xs font-semibold text-slate-400">{rank?.xp || 0} XP</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-gg-input">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${RANK_COLOR[rank?.id] || RANK_COLOR.iron}`}
            style={{ width: `${rank?.progress || 8}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge.id}
              title={t(badge.hint)}
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                badge.earned
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200"
                  : "bg-slate-100 text-slate-400 line-through dark:bg-gg-input"
              }`}
            >
              {t(badge.name)}
            </span>
          ))}
        </div>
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
        <button type="button" onClick={toggleSound} className="menu-row justify-between">
          <span className="inline-flex items-center gap-2">
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {t("Âm thanh giao diện")}
          </span>
          <span className="text-xs font-bold text-slate-400">{soundOn ? t("Bật") : t("Tắt")}</span>
        </button>
        <button type="button" onClick={() => go("help")} className="menu-row">
          <HelpCircle className="h-4 w-4" /> {t("Giúp đỡ và phản hồi")}
        </button>
        <button type="button" onClick={() => go("premium")} className="menu-row text-amber-700">
          <Crown className="h-4 w-4" /> {t("Nâng cấp Premium")}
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
