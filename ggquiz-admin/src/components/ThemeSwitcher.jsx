import { Button, Tooltip, message } from "antd";
import { BgColorsOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import useAdminTheme from "../theme/useAdminTheme";
import { setTheme } from "../theme/prefs";
import { PALETTES } from "../theme/palettes";

/** Hai nút đổi nhanh: chế độ sáng / tối và phong cách. */
export default function ThemeSwitcher() {
  const { style, mode } = useAdminTheme();
  const styles = Object.keys(PALETTES);
  const nextStyle = styles[(styles.indexOf(style) + 1) % styles.length];
  const nextMode = mode === "dark" ? "light" : "dark";

  const change = (patch) => {
    if (!setTheme(patch)) message.warning("Trình duyệt không cho lưu nên giao diện sẽ mất khi tải lại trang.");
  };

  const modeLabel = nextMode === "light" ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối";
  const styleLabel = `Chuyển sang phong cách ${PALETTES[nextStyle].name}`;

  return (
    <div className="admin-switcher">
      <Tooltip title={modeLabel}>
        <Button
          aria-label={modeLabel}
          icon={nextMode === "light" ? <SunOutlined /> : <MoonOutlined />}
          onClick={() => change({ mode: nextMode })}
        />
      </Tooltip>
      <Tooltip title={styleLabel}>
        <Button aria-label={styleLabel} icon={<BgColorsOutlined />} onClick={() => change({ style: nextStyle })} />
      </Tooltip>
    </div>
  );
}
