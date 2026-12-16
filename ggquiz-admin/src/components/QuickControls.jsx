import { useSyncExternalStore } from "react";
import { Button, Tooltip, message } from "antd";
import { BgColorsOutlined, MoonOutlined, SoundOutlined, SunOutlined } from "@ant-design/icons";
import { nextThemeStyle, themeStylePosition, THEME_STYLES } from "../../../shared/uiStyles.js";
import useAdminTheme from "../theme/useAdminTheme";
import { setTheme } from "../theme/prefs";
import { PALETTES } from "../theme/palettes";
import { isUiSoundOn, playUiSound, setUiSoundOn, subscribeUiSound } from "../utils/uiSound";

const STORAGE_WARNING = "Trình duyệt không cho lưu nên lựa chọn sẽ mất khi tải lại trang.";

function MutedIcon() {
  return (
    <span className="quick-muted" aria-hidden="true">
      <SoundOutlined />
    </span>
  );
}

/**
 * Cụm 3 nút nhanh trên thanh đầu trang và trang đăng nhập:
 * Phong cách (xoay vòng 1 → … → N → 1 theo shared/uiStyles.js), Chế độ sáng / tối, Âm thanh.
 */
export default function QuickControls() {
  const { style, mode } = useAdminTheme();
  const soundOn = useSyncExternalStore(subscribeUiSound, isUiSoundOn);
  const nextStyle = nextThemeStyle(style);
  const nextMode = mode === "dark" ? "light" : "dark";

  const cycleStyle = () => {
    if (!setTheme({ style: nextStyle })) message.warning(STORAGE_WARNING);
    message.open({
      key: "admin-style",
      type: "info",
      icon: <BgColorsOutlined />,
      content: `Phong cách ${PALETTES[nextStyle].name} (${themeStylePosition(nextStyle)}/${THEME_STYLES.length})`,
      duration: 1.6,
    });
  };

  const toggleMode = () => {
    if (!setTheme({ mode: nextMode })) message.warning(STORAGE_WARNING);
  };

  const toggleSound = () => {
    if (!setUiSoundOn(!soundOn)) message.warning(STORAGE_WARNING);
    // Bật lại thì kêu một tiếng để biết đã có tiếng; nút này không qua bộ lắng nghe chung
    if (!soundOn) playUiSound("toggle", { force: true });
  };

  const styleLabel = `Phong cách: ${PALETTES[style]?.name}. Bấm để chuyển sang ${PALETTES[nextStyle].name}`;
  const modeLabel = nextMode === "light" ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối";
  const soundLabel = soundOn ? "Tắt âm thanh hiệu ứng" : "Bật âm thanh hiệu ứng";

  return (
    <div className="admin-switcher" role="group" aria-label="Điều khiển nhanh">
      <Tooltip title={styleLabel}>
        <Button aria-label={styleLabel} icon={<BgColorsOutlined />} onClick={cycleStyle}>
          <span className="quick-label">{PALETTES[style]?.name}</span>
        </Button>
      </Tooltip>
      <Tooltip title={modeLabel}>
        <Button aria-label={modeLabel} icon={nextMode === "light" ? <SunOutlined /> : <MoonOutlined />} onClick={toggleMode} />
      </Tooltip>
      <Tooltip title={soundLabel}>
        <Button
          aria-label={soundLabel}
          aria-pressed={soundOn}
          data-sfx-skip
          icon={soundOn ? <SoundOutlined /> : <MutedIcon />}
          onClick={toggleSound}
        />
      </Tooltip>
    </div>
  );
}
