import { Moon, Sun } from "lucide-react";
import { useUserSettings } from "../../context/UserSettingsContext";
import { t } from "../../i18n";

/**
 * Công tắc Sáng / Tối có mặt trời và mặt trăng trượt qua lại (styles/components.css, .gg-daynight).
 * Đọc và ghi cùng một chỗ (UserSettingsContext) nên nút trên thanh đầu trang và trong Cài đặt luôn khớp.
 * `size`: "sm" trên thanh đầu trang, "lg" trong Cài đặt (có chữ).
 */
function ThemeToggle({ size = "sm", className = "" }) {
  const { theme, setTheme } = useUserSettings();
  const dark = theme === "dark";
  const label = dark ? t("Chuyển sang chế độ sáng") : t("Chuyển sang chế độ tối");
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      data-sfx="hover"
      data-size={size}
      onClick={() => setTheme(dark ? "light" : "dark")}
      title={label}
      aria-label={label}
      className={`gg-daynight ${className}`}
    >
      <span className="gg-daynight__track" aria-hidden="true">
        <span className="gg-daynight__stars" />
        <span className="gg-daynight__knob">
          <Sun className="gg-daynight__sun" />
          <Moon className="gg-daynight__moon" />
        </span>
      </span>
      {size === "lg" ? <span className="gg-daynight__text">{dark ? t("Tối") : t("Sáng")}</span> : null}
    </button>
  );
}

export default ThemeToggle;
